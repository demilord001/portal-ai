"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

/**
 * Strips markdown formatting symbols for clean plain-text WhatsApp sharing.
 */
export function stripMarkdownForWhatsApp(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, (block) =>
      block.replace(/^```[^\n]*\n?/, "").replace(/```$/, "")
    )
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1 ($2)")
    .replace(/^\s*[-*+]\s+/gm, "• ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let partIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${partIdx++}`;

    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key} className="font-semibold text-ink">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-bg px-1.5 py-0.5 font-mono text-[0.85em] text-ink"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(token);
      if (linkMatch) {
        nodes.push(
          <a
            key={key}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-green underline underline-offset-2 hover:opacity-80"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function SafeMarkdown({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  const blocks = React.useMemo(() => {
    const lines = content.replace(/\r\n/g, "\n").split("\n");
    const out: React.ReactNode[] = [];
    let i = 0;
    let blockKey = 0;

    while (i < lines.length) {
      const line = lines[i] ?? "";

      // Fenced code block
      if (line.trim().startsWith("```")) {
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) {
          codeLines.push(lines[i] ?? "");
          i++;
        }
        i++; // skip closing ```
        out.push(
          <pre
            key={`b-${blockKey++}`}
            className="overflow-x-auto rounded-[12px] border border-line bg-bg p-3 font-mono text-xs leading-relaxed text-ink"
          >
            <code>{codeLines.join("\n")}</code>
          </pre>
        );
        continue;
      }

      // Blank line
      if (!line.trim()) {
        i++;
        continue;
      }

      // Headings
      const headingMatch = /^(#{1,3})\s+(.+)$/.exec(line);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const text = headingMatch[2];
        const k = `b-${blockKey++}`;
        if (level === 1) {
          out.push(
            <h2 key={k} className="mt-3 text-base font-bold text-ink first:mt-0">
              {renderInline(text, k)}
            </h2>
          );
        } else if (level === 2) {
          out.push(
            <h3 key={k} className="mt-2.5 text-sm font-bold text-ink first:mt-0">
              {renderInline(text, k)}
            </h3>
          );
        } else {
          out.push(
            <h4
              key={k}
              className="mt-2 text-sm font-semibold text-ink first:mt-0"
            >
              {renderInline(text, k)}
            </h4>
          );
        }
        i++;
        continue;
      }

      // Blockquote
      if (line.trim().startsWith(">")) {
        const quoteLines: string[] = [];
        while (i < lines.length && (lines[i] ?? "").trim().startsWith(">")) {
          quoteLines.push((lines[i] ?? "").trim().replace(/^>\s?/, ""));
          i++;
        }
        const k = `b-${blockKey++}`;
        out.push(
          <blockquote
            key={k}
            className="border-l-2 border-green pl-3 text-sm text-muted italic"
          >
            {renderInline(quoteLines.join(" "), k)}
          </blockquote>
        );
        continue;
      }

      // Unordered list
      if (/^\s*[-*+]\s+/.test(line)) {
        const items: string[] = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i] ?? "")) {
          items.push((lines[i] ?? "").replace(/^\s*[-*+]\s+/, ""));
          i++;
        }
        const k = `b-${blockKey++}`;
        out.push(
          <ul key={k} className="list-disc space-y-1 pl-5 text-sm leading-[1.6]">
            {items.map((item, idx) => (
              <li key={`${k}-li-${idx}`}>{renderInline(item, `${k}-${idx}`)}</li>
            ))}
          </ul>
        );
        continue;
      }

      // Ordered list
      if (/^\s*\d+\.\s+/.test(line)) {
        const items: string[] = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i] ?? "")) {
          items.push((lines[i] ?? "").replace(/^\s*\d+\.\s+/, ""));
          i++;
        }
        const k = `b-${blockKey++}`;
        out.push(
          <ol
            key={k}
            className="list-decimal space-y-1 pl-5 text-sm leading-[1.6]"
          >
            {items.map((item, idx) => (
              <li key={`${k}-li-${idx}`}>{renderInline(item, `${k}-${idx}`)}</li>
            ))}
          </ol>
        );
        continue;
      }

      // Paragraph
      const paraLines: string[] = [];
      while (
        i < lines.length &&
        (lines[i] ?? "").trim() &&
        !/^(#{1,3}\s+|>\s?|```|\s*[-*+]\s+|\s*\d+\.\s+)/.test(lines[i] ?? "")
      ) {
        paraLines.push(lines[i] ?? "");
        i++;
      }
      const k = `b-${blockKey++}`;
      out.push(
        <p key={k} className="text-sm leading-[1.6] whitespace-pre-wrap text-ink">
          {renderInline(paraLines.join("\n"), k)}
        </p>
      );
    }

    return out;
  }, [content]);

  return <div className={cn("space-y-2.5", className)}>{blocks}</div>;
}
