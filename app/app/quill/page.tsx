import type { Metadata } from "next";
import { AssistantChatShell } from "@/components/dashboard/assistant-chat-shell";

export const metadata: Metadata = {
  title: "Quill.ai",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function QuillPage({
  searchParams,
}: {
  searchParams: Promise<{ prompt?: string | string[] }>;
}) {
  const resolved = await searchParams;
  const prompt = Array.isArray(resolved.prompt)
    ? (resolved.prompt[0] ?? "")
    : (resolved.prompt ?? "");

  return <AssistantChatShell slug="quill" initialPrompt={prompt} />;
}
