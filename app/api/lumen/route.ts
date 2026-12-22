import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import sharp from "sharp";
import { z } from "zod";
import { getToolLimits } from "@/config/ai-limits";
import { TOOL_COSTS } from "@/config/credits";
import { assets, getDb } from "@/db";
import { formatBrandProfileContext } from "@/lib/ai/context";
import { AiError, generateImage, generateText } from "@/lib/ai/generate";
import {
  checkAndIncrementGlobalDailyCap,
  checkAndIncrementUserHourlyLimit,
} from "@/lib/ai/limits";
import { isClerkConfigured } from "@/lib/clerk";
import {
  appendMessageToConversation,
  createConversationForUser,
  getConversationForUser,
} from "@/lib/conversations";
import {
  chargeCredits,
  ensureUser,
  getBalance,
  grantMonthlyCredits,
  refundCredits,
} from "@/lib/credits";
import { isBlobStorageConfigured, isDatabaseConfigured } from "@/lib/env";
import { getUserProfile } from "@/lib/profile";
import { putStoredFile } from "@/lib/storage";
import { ensureDbUserForClerkUser } from "@/lib/user-sync";
import {
  LUMEN_PORTAL_RULES,
  LUMEN_SYSTEM_PROMPT,
  inferLumenTask,
  type AspectRatioOption,
} from "@/prompts/lumen";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO_STORE = { "Cache-Control": "no-store" } as const;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_UPLOAD_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const aspectRatioSchema = z.enum(["1:1", "9:16", "16:9"]).default("1:1");

const plannerResponseSchema = z.object({
  action: z.enum(["generate", "clarify", "refuse"]),
  imagePrompt: z.string().optional(),
  aspectRatio: z.enum(["1:1", "9:16", "16:9"]).optional(),
  reply: z.string().min(1),
});

function parsePlannerJson(raw: string): z.infer<typeof plannerResponseSchema> | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/, "")
    .trim();
  try {
    const parsed = JSON.parse(cleaned);
    const validated = plannerResponseSchema.safeParse(parsed);
    return validated.success ? validated.data : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  if (!isClerkConfigured) {
    return NextResponse.json(
      { error: "Authentication is not configured." },
      { status: 503, headers: NO_STORE }
    );
  }

  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) {
    return NextResponse.json(
      { error: "Please sign in first." },
      { status: 401, headers: NO_STORE }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured yet." },
      { status: 503, headers: NO_STORE }
    );
  }

  if (!isBlobStorageConfigured()) {
    return NextResponse.json(
      {
        error:
          "File storage is not configured yet. Please add BLOB_READ_WRITE_TOKEN.",
      },
      { status: 503, headers: NO_STORE }
    );
  }

  let message = "";
  let conversationId: string | null = null;
  let aspectRatio: AspectRatioOption = "1:1";
  let uploadedImage: { base64: string; mimeType: string } | undefined;

  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    message = String(formData.get("message") ?? "").trim();
    const rawConvId = formData.get("conversationId");
    conversationId =
      typeof rawConvId === "string" && rawConvId.trim()
        ? rawConvId.trim()
        : null;
    const arParsed = aspectRatioSchema.safeParse(formData.get("aspectRatio"));
    if (arParsed.success) aspectRatio = arParsed.data;

    const file = formData.get("image");
    if (file instanceof File && file.size > 0) {
      if (!ALLOWED_UPLOAD_MIMES.has(file.type)) {
        return NextResponse.json(
          { error: "Please upload a JPEG, PNG, or WebP image." },
          { status: 400, headers: NO_STORE }
        );
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          { error: "Uploaded image must be 5 MB or smaller." },
          { status: 400, headers: NO_STORE }
        );
      }
      const arrayBuf = await file.arrayBuffer();
      uploadedImage = {
        base64: Buffer.from(arrayBuf).toString("base64"),
        mimeType: file.type,
      };
    }
  } else {
    const body = (await request.json().catch(() => null)) as {
      message?: string;
      conversationId?: string | null;
      aspectRatio?: string;
    } | null;
    if (!body) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400, headers: NO_STORE }
      );
    }
    message = String(body.message ?? "").trim();
    conversationId = body.conversationId?.trim() || null;
    const arParsed = aspectRatioSchema.safeParse(body.aspectRatio);
    if (arParsed.success) aspectRatio = arParsed.data;
  }

  if (!message) {
    return NextResponse.json(
      { error: "Please describe the image you want." },
      { status: 400, headers: NO_STORE }
    );
  }

  if (conversationId && !z.string().uuid().safeParse(conversationId).success) {
    return NextResponse.json(
      { error: "Conversation not found." },
      { status: 404, headers: NO_STORE }
    );
  }

  const task = inferLumenTask(message, Boolean(uploadedImage));
  const limits = getToolLimits(task);
  if (message.length > limits.maxInputChars) {
    return NextResponse.json(
      {
        error: `Your description is too long. Please keep it under ${limits.maxInputChars.toLocaleString()} characters.`,
      },
      { status: 400, headers: NO_STORE }
    );
  }

  const portalUser =
    (await ensureDbUserForClerkUser(clerkUserId).catch(() => null)) ??
    (await ensureUser(clerkUserId, "unknown@portal.local"));
  await grantMonthlyCredits(portalUser.id);

  const userRate = await checkAndIncrementUserHourlyLimit(clerkUserId);
  if (!userRate.allowed) {
    return NextResponse.json(
      { error: userRate.message },
      { status: 429, headers: NO_STORE }
    );
  }

  if (conversationId) {
    const existing = await getConversationForUser(portalUser.id, conversationId);
    if (!existing || existing.conversation.assistant !== "lumen") {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404, headers: NO_STORE }
      );
    }
  }

  const creditCost = TOOL_COSTS[task];
  const referenceId = `lumen:${randomUUID()}`;
  const chargeResult = await chargeCredits(portalUser.id, creditCost, {
    assistant: "lumen",
    tool: task,
    referenceId,
  });

  if (!chargeResult.ok) {
    return NextResponse.json(
      {
        error: "insufficient_credits",
        message: "You do not have enough credits to create an image.",
        balance: chargeResult.balance,
        required: creditCost,
      },
      { status: 402, headers: NO_STORE }
    );
  }

  const globalCap = await checkAndIncrementGlobalDailyCap();
  if (!globalCap.allowed) {
    await refundCredits(portalUser.id, referenceId);
    return NextResponse.json(
      { error: globalCap.message, refunded: true },
      { status: 503, headers: NO_STORE }
    );
  }

  let refunded = false;
  const safeRefund = async () => {
    if (refunded) return;
    refunded = true;
    await refundCredits(portalUser.id, referenceId).catch(() => {});
  };

  try {
    const profile = await getUserProfile(clerkUserId);
    const brandContext = formatBrandProfileContext(profile.brandProfile);
    const plannerSystem = `${LUMEN_SYSTEM_PROMPT}\n${LUMEN_PORTAL_RULES}\n\n${brandContext}

Respond ONLY with valid JSON matching one of:
1. {"action":"generate","imagePrompt":"<single clear paragraph prompt>","aspectRatio":"${aspectRatio}","reply":"<one short line describing what you made and two ideas to refine it>"}
2. {"action":"clarify","reply":"<at most two short clarifying questions, only if truly needed>"}
3. {"action":"refuse","reply":"<polite 1-2 sentence refusal with safe alternative>"}`;

    const plannerRes = await generateText({
      tier: "fast",
      systemPrompt: plannerSystem,
      messages: [
        {
          role: "user",
          content: `Selected aspect ratio: ${aspectRatio}. ${uploadedImage ? "User attached an image to edit. " : ""}Request: ${message}`,
        },
      ],
      maxOutputTokens: 600,
    });

    const plan = parsePlannerJson(plannerRes.text);
    if (plan && (plan.action === "clarify" || plan.action === "refuse")) {
      await safeRefund();
      if (!conversationId) {
        const created = await createConversationForUser(
          portalUser.id,
          "lumen",
          message
        );
        conversationId = created.id;
      }
      await appendMessageToConversation({
        conversationId,
        role: "user",
        content: message,
      });
      const assistantMsg = await appendMessageToConversation({
        conversationId,
        role: "assistant",
        content: plan.reply,
        model: plannerRes.model,
        creditsCharged: 0,
      });
      const balance = await getBalance(portalUser.id);
      return NextResponse.json(
        {
          conversationId,
          messageId: assistantMsg.id,
          reply: plan.reply,
          image: null,
          creditsCharged: 0,
          balance,
        },
        { status: 200, headers: NO_STORE }
      );
    }

    const finalPrompt = plan?.imagePrompt?.trim() || message;
    const finalAspect = plan?.aspectRatio ?? aspectRatio;
    const generated = await generateImage({
      prompt: finalPrompt,
      aspectRatio: finalAspect,
      inputImage: uploadedImage,
    });

    // Convert to optimised WebP + 480px thumbnail WebP
    const webpBuffer = await sharp(generated.bytes)
      .webp({ quality: 84 })
      .toBuffer();
    const meta = await sharp(webpBuffer).metadata();

    const thumbBuffer = await sharp(webpBuffer)
      .resize({ width: 480, withoutEnlargement: true })
      .webp({ quality: 76 })
      .toBuffer();
    const thumbMeta = await sharp(thumbBuffer).metadata();

    const assetUuid = randomUUID();
    const imageKey = `lumen/${portalUser.id}/${assetUuid}.webp`;
    const thumbKey = `lumen/${portalUser.id}/${assetUuid}-thumb.webp`;

    const [storedImage, storedThumb] = await Promise.all([
      putStoredFile({
        key: imageKey,
        body: webpBuffer,
        contentType: "image/webp",
      }),
      putStoredFile({
        key: thumbKey,
        body: thumbBuffer,
        contentType: "image/webp",
      }),
    ]);

    if (!conversationId) {
      const created = await createConversationForUser(
        portalUser.id,
        "lumen",
        message
      );
      conversationId = created.id;
    }

    await appendMessageToConversation({
      conversationId,
      role: "user",
      content: message,
    });

    const replyText =
      plan?.reply ??
      "Here is your image. Try asking to adjust the colours or style.";

    const assistantMsg = await appendMessageToConversation({
      conversationId,
      role: "assistant",
      content: replyText,
      model: generated.model,
      creditsCharged: creditCost,
    });

    const db = getDb();
    const [imageRow] = await db
      .insert(assets)
      .values([
        {
          userId: portalUser.id,
          conversationId,
          kind: "image",
          url: storedImage.url,
          storageKey: storedImage.storageKey,
          mime: "image/webp",
          width: meta.width ?? null,
          height: meta.height ?? null,
        },
        {
          userId: portalUser.id,
          conversationId,
          kind: "thumbnail",
          url: storedThumb.url,
          storageKey: storedThumb.storageKey,
          mime: "image/webp",
          width: thumbMeta.width ?? null,
          height: thumbMeta.height ?? null,
        },
      ])
      .returning();

    const balance = await getBalance(portalUser.id);
    return NextResponse.json(
      {
        conversationId,
        messageId: assistantMsg.id,
        reply: replyText,
        image: {
          id: imageRow!.id,
          url: storedImage.url,
          thumbnailUrl: storedThumb.url,
          mime: "image/webp",
          width: meta.width ?? null,
          height: meta.height ?? null,
        },
        model: generated.model,
        creditsCharged: creditCost,
        balance,
      },
      { status: 200, headers: NO_STORE }
    );
  } catch (err) {
    await safeRefund();
    const balance = await getBalance(portalUser.id).catch(
      () => chargeResult.balance
    );
    const mapped =
      err instanceof AiError
        ? err
        : new AiError(
            "provider_error",
            "Could not create that image right now. Your credits have been refunded.",
            true
          );

    return NextResponse.json(
      {
        error: mapped.message,
        code: mapped.code,
        refunded: true,
        balance,
      },
      { status: mapped.code === "content_blocked" ? 400 : 502, headers: NO_STORE }
    );
  }
}
