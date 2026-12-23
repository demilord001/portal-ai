import "server-only";
import { GoogleGenAI } from "@google/genai";
import { AI_IMAGE_TIMEOUT_MS, AI_TEXT_TIMEOUT_MS } from "@/config/ai-limits";
import {
  IMAGE_MODELS,
  getModelsForTier,
  type ImageModelConfig,
  type ModelTier,
  type TextModelConfig,
} from "@/config/models";
import {
  getAiProviderOrder,
  getGeminiApiKey,
  getGroqApiKey,
  isGeminiConfigured,
  isGroqConfigured,
} from "@/lib/env";

const GROQ_CHAT_COMPLETIONS_URL =
  "https://api.groq.com/openai/v1/chat/completions";

export type AiErrorCode =
  | "not_configured"
  | "rate_limited"
  | "timeout"
  | "content_blocked"
  | "provider_error"
  | "aborted";

export class AiError extends Error {
  readonly code: AiErrorCode;
  readonly retryable: boolean;

  constructor(code: AiErrorCode, message: string, retryable = false) {
    super(message);
    this.name = "AiError";
    this.code = code;
    this.retryable = retryable;
  }
}

export interface ChatTurnMessage {
  role: "user" | "assistant";
  content: string;
}

export interface GenerateTextOptions {
  tier: ModelTier;
  systemPrompt: string;
  messages: ChatTurnMessage[];
  maxOutputTokens?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Optional provider runner override for automated testing. */
  _testRunner?: (modelId: string) => AsyncIterable<string>;
}

export interface StreamTextResult {
  model: string;
  stream: AsyncGenerator<string, void, unknown>;
}

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

export function getGeminiClient(): GoogleGenAI {
  if (!isGeminiConfigured()) {
    throw new AiError(
      "not_configured",
      "The AI service is not configured yet. Please add GEMINI_API_KEY.",
      false
    );
  }
  const key = getGeminiApiKey();
  if (!cachedClient || cachedApiKey !== key) {
    cachedApiKey = key;
    cachedClient = new GoogleGenAI({ apiKey: key });
  }
  return cachedClient;
}

export function mapProviderError(error: unknown): AiError {
  if (error instanceof AiError) return error;

  const message =
    error instanceof Error ? error.message : String(error ?? "Unknown error");
  const lower = message.toLowerCase();

  if (
    lower.includes("abort") ||
    (error instanceof Error && error.name === "AbortError")
  ) {
    return new AiError("aborted", "Generation stopped.", false);
  }

  if (lower.includes("timed out") || lower.includes("timeout")) {
    return new AiError(
      "timeout",
      "The assistant took too long to respond. Please try again.",
      true
    );
  }

  if (
    lower.includes("429") ||
    lower.includes("resource_exhausted") ||
    lower.includes("rate limit") ||
    lower.includes("quota")
  ) {
    return new AiError(
      "rate_limited",
      "The assistant is busy right now. Please try again in a moment.",
      true
    );
  }

  if (
    lower.includes("safety") ||
    lower.includes("blocked") ||
    lower.includes("prohibited")
  ) {
    return new AiError(
      "content_blocked",
      "That request could not be completed safely. Please rephrase and try again.",
      false
    );
  }

  if (
    lower.includes("500") ||
    lower.includes("502") ||
    lower.includes("503") ||
    lower.includes("504") ||
    lower.includes("unavailable") ||
    lower.includes("network") ||
    lower.includes("fetch failed") ||
    lower.includes("econnreset")
  ) {
    return new AiError(
      "provider_error",
      "Temporary connection issue with the AI service. Please try again.",
      true
    );
  }

  return new AiError(
    "provider_error",
    "We could not complete that request right now. Please try again.",
    false
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function normalizeChatHistory(
  messages: ChatTurnMessage[]
): ChatTurnMessage[] {
  const cleaned: ChatTurnMessage[] = [];

  for (const msg of messages) {
    const content = msg.content.trim();
    if (!content) continue;

    // Conversation must start with a user turn.
    if (cleaned.length === 0 && msg.role !== "user") continue;

    const prev = cleaned[cleaned.length - 1];
    if (prev && prev.role === msg.role) {
      prev.content = `${prev.content}\n\n${content}`;
    } else {
      cleaned.push({ role: msg.role, content });
    }
  }

  return cleaned;
}

function buildGeminiContents(messages: ChatTurnMessage[]) {
  return normalizeChatHistory(messages).map((msg) => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.content }],
  }));
}

async function* callGeminiStream(
  model: TextModelConfig,
  options: GenerateTextOptions,
  timeoutSignal: AbortSignal
): AsyncGenerator<string, void, unknown> {
  if (options._testRunner) {
    for await (const chunk of options._testRunner(model.id)) {
      if (timeoutSignal.aborted) {
        throw new AiError("timeout", "Generation timed out.", true);
      }
      if (chunk) yield chunk;
    }
    return;
  }

  const ai = getGeminiClient();
  const responseStream = await ai.models.generateContentStream({
    model: model.id,
    contents: buildGeminiContents(options.messages),
    config: {
      systemInstruction: options.systemPrompt,
      maxOutputTokens: options.maxOutputTokens ?? 2048,
      abortSignal: timeoutSignal,
    },
  });

  for await (const chunk of responseStream) {
    if (timeoutSignal.aborted) {
      throw new AiError("timeout", "Generation timed out.", true);
    }
    const text = chunk.text;
    if (text) {
      yield text;
    }
  }
}

async function* callGroqStream(
  model: TextModelConfig,
  options: GenerateTextOptions,
  timeoutSignal: AbortSignal
): AsyncGenerator<string, void, unknown> {
  if (!isGroqConfigured()) {
    throw new AiError(
      "not_configured",
      "The Groq AI service is not configured yet. Please add GROQ_API_KEY.",
      false
    );
  }

  const key = getGroqApiKey();
  const normalized = normalizeChatHistory(options.messages);
  const apiMessages = [
    { role: "system", content: options.systemPrompt },
    ...normalized.map((msg) => ({
      role: msg.role,
      content: msg.content,
    })),
  ];

  const response = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: model.id,
      messages: apiMessages,
      max_completion_tokens: options.maxOutputTokens ?? 2048,
      ...(model.id.startsWith("openai/gpt-oss-")
        ? { reasoning_effort: "low" }
        : {}),
      stream: true,
    }),
    signal: timeoutSignal,
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(
      `Groq HTTP ${response.status}: ${errorText.slice(0, 300)}`
    );
  }

  if (!response.body) {
    throw new AiError(
      "provider_error",
      "We could not complete that request right now. Please try again.",
      true
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      if (timeoutSignal.aborted) {
        throw new AiError("timeout", "Generation timed out.", true);
      }

      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || !line.startsWith("data:")) continue;

        const payload = line.slice(5).trim();
        if (payload === "[DONE]") {
          return;
        }

        let parsed: {
          choices?: Array<{
            delta?: { content?: string | null };
            finish_reason?: string | null;
          }>;
          error?: { message?: string };
        };
        try {
          parsed = JSON.parse(payload);
        } catch {
          continue;
        }

        if (parsed.error?.message) {
          throw new Error(`Groq stream error: ${parsed.error.message}`);
        }

        const text = parsed.choices?.[0]?.delta?.content;
        if (text) {
          yield text;
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

async function* callModelStream(
  model: TextModelConfig,
  options: GenerateTextOptions,
  timeoutSignal: AbortSignal
): AsyncGenerator<string, void, unknown> {
  if (options._testRunner) {
    for await (const chunk of options._testRunner(model.id)) {
      if (timeoutSignal.aborted) {
        throw new AiError("timeout", "Generation timed out.", true);
      }
      if (chunk) yield chunk;
    }
    return;
  }

  if (model.provider === "groq") {
    yield* callGroqStream(model, options, timeoutSignal);
    return;
  }

  yield* callGeminiStream(model, options, timeoutSignal);
}

function isProviderConfigured(provider: TextModelConfig["provider"]): boolean {
  if (provider === "groq") return isGroqConfigured();
  return isGeminiConfigured();
}

async function openStreamWithRetryAndFallback(
  options: GenerateTextOptions
): Promise<StreamTextResult> {
  const ordered = getModelsForTier(options.tier, getAiProviderOrder());
  const candidates: TextModelConfig[] = options._testRunner
    ? ordered
    : ordered.filter((m) => isProviderConfigured(m.provider));

  if (candidates.length === 0) {
    throw new AiError(
      "not_configured",
      "No AI provider is configured yet. Please add GROQ_API_KEY or GEMINI_API_KEY.",
      false
    );
  }

  const timeoutMs = options.timeoutMs ?? AI_TEXT_TIMEOUT_MS;

  let lastError: AiError | null = null;

  for (const model of candidates) {
    // Try each model (with 1 retry on retryable errors), then fall back to the next model across providers.
    for (let attempt = 0; attempt < 2; attempt++) {
      if (options.signal?.aborted) {
        throw new AiError("aborted", "Generation stopped.", false);
      }

      const controller = new AbortController();
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs);

      const onParentAbort = () => controller.abort();
      options.signal?.addEventListener("abort", onParentAbort, { once: true });

      try {
        const gen = callModelStream(model, options, controller.signal);
        // Pull the first chunk before returning so errors on connect/first-token trigger retry/fallback!
        const first = await gen.next();

        async function* wrappedStream(): AsyncGenerator<string, void, unknown> {
          try {
            if (!first.done && first.value) {
              yield first.value;
            }
            if (!first.done) {
              for await (const chunk of gen) {
                yield chunk;
              }
            }
          } catch (err) {
            if (options.signal?.aborted && !timedOut) {
              throw new AiError("aborted", "Generation stopped.", false);
            }
            if (timedOut) {
              throw new AiError(
                "timeout",
                "The assistant took too long to respond. Please try again.",
                true
              );
            }
            throw mapProviderError(err);
          } finally {
            clearTimeout(timer);
            options.signal?.removeEventListener("abort", onParentAbort);
          }
        }

        return {
          model: model.id,
          stream: wrappedStream(),
        };
      } catch (err) {
        clearTimeout(timer);
        options.signal?.removeEventListener("abort", onParentAbort);

        if (options.signal?.aborted && !timedOut) {
          throw new AiError("aborted", "Generation stopped.", false);
        }

        const mapped = timedOut
          ? new AiError(
              "timeout",
              "The assistant took too long to respond. Please try again.",
              true
            )
          : mapProviderError(err);

        lastError = mapped;

        if (mapped.code === "not_configured" || mapped.code === "content_blocked") {
          throw mapped;
        }

        if (mapped.retryable && attempt === 0) {
          await sleep(350);
          continue;
        }
        break;
      }
    }
  }

  throw (
    lastError ??
    new AiError(
      "provider_error",
      "We could not complete that request right now. Please try again.",
      false
    )
  );
}

/**
 * Streams text from the configured provider for the given model tier,
 * with timeout, single retry on transient errors, and automatic tier fallback.
 */
export async function streamText(
  options: GenerateTextOptions
): Promise<StreamTextResult> {
  return openStreamWithRetryAndFallback(options);
}

/**
 * Non-streaming helper built on top of streamText.
 */
export async function generateText(
  options: GenerateTextOptions
): Promise<{ text: string; model: string }> {
  const { model, stream } = await streamText(options);
  let text = "";
  for await (const chunk of stream) {
    text += chunk;
  }
  return { text, model };
}

export interface GenerateImageOptions {
  prompt: string;
  aspectRatio?: "1:1" | "9:16" | "16:9";
  inputImage?: {
    base64: string;
    mimeType: string;
  };
  timeoutMs?: number;
  signal?: AbortSignal;
}

export interface GenerateImageResult {
  bytes: Buffer;
  mimeType: string;
  model: string;
}

async function callGeminiImage(
  model: ImageModelConfig,
  options: GenerateImageOptions,
  timeoutSignal: AbortSignal
): Promise<GenerateImageResult> {
  const ai = getGeminiClient();

  const parts: Array<
    | { text: string }
    | { inlineData: { data: string; mimeType: string } }
  > = [];

  if (options.inputImage) {
    parts.push({
      inlineData: {
        data: options.inputImage.base64,
        mimeType: options.inputImage.mimeType,
      },
    });
  }
  parts.push({ text: options.prompt });

  const response = await ai.models.generateContent({
    model: model.id,
    contents: [{ role: "user", parts }],
    config: {
      responseModalities: ["IMAGE", "TEXT"],
      imageConfig: {
        aspectRatio: options.aspectRatio ?? "1:1",
      },
      abortSignal: timeoutSignal,
    },
  });

  const candidate = response.candidates?.[0];
  const finishReason = candidate?.finishReason;
  if (finishReason === "SAFETY" || finishReason === "PROHIBITED_CONTENT") {
    throw new AiError(
      "content_blocked",
      "That image could not be created safely. Please try a different idea.",
      false
    );
  }

  for (const part of candidate?.content?.parts ?? []) {
    if (part.inlineData?.data) {
      return {
        bytes: Buffer.from(part.inlineData.data, "base64"),
        mimeType: part.inlineData.mimeType ?? "image/png",
        model: model.id,
      };
    }
  }

  throw new AiError(
    "provider_error",
    "No image was returned. Your credits have been refunded.",
    true
  );
}

/**
 * Generates or edits an image using the configured image model tier,
 * with timeout, single retry on transient errors, and automatic fallback.
 */
export async function generateImage(
  options: GenerateImageOptions
): Promise<GenerateImageResult> {
  const candidates: ImageModelConfig[] = [
    IMAGE_MODELS.primary,
    IMAGE_MODELS.fallback,
  ];
  const timeoutMs = options.timeoutMs ?? AI_IMAGE_TIMEOUT_MS;
  let lastError: AiError | null = null;

  for (const model of candidates) {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (options.signal?.aborted) {
        throw new AiError("aborted", "Image generation stopped.", false);
      }

      const controller = new AbortController();
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs);

      const onParentAbort = () => controller.abort();
      options.signal?.addEventListener("abort", onParentAbort, { once: true });

      try {
        const result = await callGeminiImage(model, options, controller.signal);
        clearTimeout(timer);
        options.signal?.removeEventListener("abort", onParentAbort);
        return result;
      } catch (err) {
        clearTimeout(timer);
        options.signal?.removeEventListener("abort", onParentAbort);

        if (options.signal?.aborted && !timedOut) {
          throw new AiError("aborted", "Image generation stopped.", false);
        }

        const mapped = timedOut
          ? new AiError(
              "timeout",
              "Image generation took too long. Your credits have been refunded.",
              true
            )
          : mapProviderError(err);

        lastError = mapped;

        if (mapped.code === "not_configured" || mapped.code === "content_blocked") {
          throw mapped;
        }

        if (mapped.retryable && attempt === 0) {
          await sleep(400);
          continue;
        }
        break;
      }
    }
  }

  throw (
    lastError ??
    new AiError(
      "provider_error",
      "We could not create that image right now. Your credits have been refunded.",
      false
    )
  );
}
