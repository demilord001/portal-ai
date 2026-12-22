import type { Metadata } from "next";
import { AssistantChat } from "@/components/chat/assistant-chat";

export const metadata: Metadata = {
  title: "Ledger.ai",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function LedgerPage({
  searchParams,
}: {
  searchParams: Promise<{ prompt?: string | string[] }>;
}) {
  const resolved = await searchParams;
  const prompt = Array.isArray(resolved.prompt)
    ? (resolved.prompt[0] ?? "")
    : (resolved.prompt ?? "");

  return <AssistantChat slug="ledger" initialPrompt={prompt} />;
}
