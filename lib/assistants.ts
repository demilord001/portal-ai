import type { LucideIcon } from "lucide-react";
import { AudioLines, Briefcase, Image as ImageIcon, PenLine } from "lucide-react";
import type { AssistantId } from "@/lib/onboarding-schema";

export type AssistantSlug = AssistantId;

export interface AssistantConfig {
  slug: AssistantSlug;
  name: string;
  shortName: string;
  icon: LucideIcon;
  promise: string;
  description: string;
  isPro: boolean;
  starterPrompts: readonly [string, string, string];
}

export const ASSISTANTS: readonly AssistantConfig[] = [
  {
    slug: "quill",
    name: "Quill.ai",
    shortName: "Quill",
    icon: PenLine,
    promise: "For anything you need to write.",
    description:
      "Emails, blog posts, captions, scripts, customer replies, summaries, and translation.",
    isPro: false,
    starterPrompts: [
      "Write a short cold email to a supplier",
      "Turn my notes into a blog post",
      "Reply politely to an unhappy customer",
    ],
  },
  {
    slug: "ledger",
    name: "Ledger.ai",
    shortName: "Ledger",
    icon: Briefcase,
    promise: "For your business and your career.",
    description:
      "Business plans, pitch decks, marketing strategy, resumes, and ad copy.",
    isPro: false,
    starterPrompts: [
      "Write a one page business plan",
      "Draft a pitch deck outline",
      "Improve my resume",
    ],
  },
  {
    slug: "lumen",
    name: "Lumen.ai",
    shortName: "Lumen",
    icon: ImageIcon,
    promise: "For pictures and logos.",
    description: "Create images, design logos, and edit photos.",
    isPro: false,
    starterPrompts: [
      "Design a logo for my bakery",
      "Create a poster background",
      "Make this photo brighter",
    ],
  },
  {
    slug: "echo",
    name: "Echo.ai",
    shortName: "Echo",
    icon: AudioLines,
    promise: "For voice, music and video.",
    description:
      "Voiceovers, background tracks, short video clips, and audio or video translation.",
    isPro: true,
    starterPrompts: [
      "Record a 30 second ad voiceover",
      "Make a calm background track",
      "Translate my voice note into Hausa",
    ],
  },
] as const;

export function getAssistantBySlug(
  slug: string | undefined | null
): AssistantConfig | null {
  if (!slug) return null;
  return ASSISTANTS.find((item) => item.slug === slug) ?? null;
}
