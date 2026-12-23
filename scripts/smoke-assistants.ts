import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { routeModelTier } from "@/config/models";
import { generateImage, generateText } from "@/lib/ai/generate";
import { isGeminiConfigured } from "@/lib/env";
import { LEDGER_PORTAL_RULES, LEDGER_SYSTEM_PROMPT, inferLedgerTask } from "@/prompts/ledger";
import { LUMEN_PORTAL_RULES, LUMEN_SYSTEM_PROMPT } from "@/prompts/lumen";
import { QUILL_PORTAL_RULES, QUILL_SYSTEM_PROMPT, inferQuillTask } from "@/prompts/quill";

async function main() {
  const outPath = join(process.cwd(), "smoke-output.md");

  if (!isGeminiConfigured()) {
    const msg =
      "# Smoke Output\n\nSkipped live Gemini generation because `GEMINI_API_KEY` is not set in `.env.local`.\nAdd `GEMINI_API_KEY` to `.env.local` and re-run `npx tsx scripts/smoke-assistants.ts`.\n";
    writeFileSync(outPath, msg, "utf8");
    console.log("Wrote smoke-output.md (GEMINI_API_KEY not configured).");
    return;
  }

  const sections: string[] = [
    "# Portal Assistants Quality Smoke Test",
    `Generated: ${new Date().toISOString()}`,
    "",
  ];

  const quillPrompts = [
    {
      label: "Quill 1 — Customer reply about a late delivery",
      prompt:
        "Write a polite customer reply apologising for a 2-day late delivery of skincare products in Lagos and offering free delivery on their next order.",
    },
    {
      label: "Quill 2 — Caption set",
      prompt:
        "Write 3 short Instagram captions for a weekend jollof & grill pop-up in Abuja.",
    },
    {
      label: "Quill 3 — Yoruba translation of a short greeting",
      prompt:
        "Translate this greeting to Yoruba: 'Good morning! Thank you for choosing our bakery today. Your fresh bread is ready.'",
    },
  ];

  for (const item of quillPrompts) {
    const task = inferQuillTask(item.prompt);
    const tier = routeModelTier(task);
    const res = await generateText({
      tier,
      systemPrompt: `${QUILL_SYSTEM_PROMPT}\n${QUILL_PORTAL_RULES}`,
      messages: [{ role: "user", content: item.prompt }],
      maxOutputTokens: 900,
    });
    sections.push(
      `## ${item.label}`,
      `- Task: \`${task}\` | Tier: \`${tier}\` | Model: \`${res.model}\``,
      "",
      res.text.trim(),
      ""
    );
  }

  const ledgerPrompts = [
    {
      label: "Ledger 1 — One-page business plan for a tailor",
      prompt:
        "Just do it: write a concise one-page business plan for a bespoke womenswear tailor in Surulere, Lagos.",
    },
    {
      label: "Ledger 2 — Resume",
      prompt:
        "Just do it: improve this resume summary and 4 bullets for a junior operations coordinator in Lagos who managed 15 daily dispatch riders and cut late deliveries by 20%.",
    },
    {
      label: "Ledger 3 — Ad copy set",
      prompt:
        "Write 3 short Facebook/Instagram ad copy variants for a solar power bank for remote workers in Nigeria.",
    },
  ];

  for (const item of ledgerPrompts) {
    const task = inferLedgerTask(item.prompt);
    const tier = routeModelTier(task);
    const res = await generateText({
      tier,
      systemPrompt: `${LEDGER_SYSTEM_PROMPT}\n${LEDGER_PORTAL_RULES}`,
      messages: [{ role: "user", content: item.prompt }],
      maxOutputTokens: 1400,
    });
    sections.push(
      `## ${item.label}`,
      `- Task: \`${task}\` | Tier: \`${tier}\` | Model: \`${res.model}\``,
      "",
      res.text.trim(),
      ""
    );
  }

  const lumenPrompts = [
    {
      label: "Lumen 1 — Logo for a bakery",
      prompt:
        "Design a minimal, clean bakery logo for 'Kora Bakes' in warm green and cream on a plain background.",
      aspectRatio: "1:1" as const,
    },
    {
      label: "Lumen 2 — Social post image",
      prompt:
        "Create a warm, sunlit flat-lay photo of fresh croissants and iced coffee on a wooden table for a Saturday morning Instagram post.",
      aspectRatio: "1:1" as const,
    },
    {
      label: "Lumen 3 — Banner image",
      prompt:
        "Create a clean 16:9 hero banner showing neatly packaged skincare bottles on a travertine stone surface with soft morning light.",
      aspectRatio: "16:9" as const,
    },
  ];

  for (const item of lumenPrompts) {
    const promptRes = await generateText({
      tier: "fast",
      systemPrompt: `${LUMEN_SYSTEM_PROMPT}\n${LUMEN_PORTAL_RULES}`,
      messages: [
        {
          role: "user",
          content: `Write a single clear paragraph image prompt for: ${item.prompt}`,
        },
      ],
      maxOutputTokens: 300,
    });

    let imageStatus = "Skipped";
    try {
      const img = await generateImage({
        prompt: promptRes.text.trim(),
        aspectRatio: item.aspectRatio,
      });
      imageStatus = `Generated (${img.model}, ${img.bytes.byteLength} bytes, ${img.mimeType})`;
    } catch (err) {
      imageStatus = `Image call error: ${err instanceof Error ? err.message : String(err)}`;
    }

    sections.push(
      `## ${item.label}`,
      `- Prompt model: \`${promptRes.model}\``,
      `- Image result: ${imageStatus}`,
      "",
      `**Optimised prompt:** ${promptRes.text.trim()}`,
      ""
    );
  }

  writeFileSync(outPath, sections.join("\n"), "utf8");
  console.log(`Wrote ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
