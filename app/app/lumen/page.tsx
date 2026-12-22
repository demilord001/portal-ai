import type { Metadata } from "next";
import { LumenChat } from "@/components/chat/lumen-chat";

export const metadata: Metadata = {
  title: "Lumen.ai",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function LumenPage({
  searchParams,
}: {
  searchParams: Promise<{ prompt?: string | string[] }>;
}) {
  const resolved = await searchParams;
  const prompt = Array.isArray(resolved.prompt)
    ? (resolved.prompt[0] ?? "")
    : (resolved.prompt ?? "");

  return <LumenChat initialPrompt={prompt} />;
}
