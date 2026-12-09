"use client";

/**
 * Renders assistant Markdown as styled React nodes (never HTML), so
 * replies read like a proper document: bold terms, numbered steps, real
 * bullet lists and clickable — exclusively http(s) — sources.
 */
import { useMemo } from "react";
import { parseBlocks, parseInline, type InlineNode } from "@/lib/ai/chat-markdown";

function Inline({ text }: { text: string }) {
  const nodes = useMemo(() => parseInline(text), [text]);
  return (
    <>
      {nodes.map((node: InlineNode, index) => {
        switch (node.type) {
          case "strong":
            return (
              <strong key={index} className="font-semibold text-ink">
                {node.value}
              </strong>
            );
          case "em":
            return (
              <em key={index} className="italic">
                {node.value}
              </em>
            );
          case "code":
            return (
              <code
                key={index}
                className="rounded bg-paper-shade px-1 py-0.5 font-mono text-[12px] text-ink"
              >
                {node.value}
              </code>
            );
          case "link":
            return (
              <a
                key={index}
                href={node.href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium break-words underline decoration-gold/60 underline-offset-2 transition-colors hover:text-ink hover:decoration-gold"
              >
                {node.text}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            );
          default:
            return <span key={index}>{node.value}</span>;
        }
      })}
    </>
  );
}

export function AssistantMarkdown({ text }: { text: string }) {
  const blocks = useMemo(() => parseBlocks(text), [text]);

  return (
    <div className="space-y-2">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "heading": {
            const size =
              block.level === 1
                ? "text-[15px]"
                : block.level === 2
                  ? "text-[14px]"
                  : "text-[13px]";
            return (
              <p key={index} className={`${size} leading-snug font-semibold text-ink`}>
                <Inline text={block.text} />
              </p>
            );
          }
          case "list":
            return block.ordered ? (
              <ol
                key={index}
                start={block.start}
                className="my-1 list-decimal space-y-1 pl-5 marker:text-[11px] marker:font-semibold marker:text-gold"
              >
                {block.items.map((item, i) => (
                  <li key={i} className="pl-0.5">
                    <Inline text={item} />
                  </li>
                ))}
              </ol>
            ) : (
              <ul key={index} className="my-1 list-disc space-y-1 pl-4 marker:text-gold">
                {block.items.map((item, i) => (
                  <li key={i} className="pl-0.5">
                    <Inline text={item} />
                  </li>
                ))}
              </ul>
            );
          case "quote":
            return (
              <blockquote
                key={index}
                className="border-l-2 border-gold/50 pl-3 text-[13px] text-muted italic"
              >
                <Inline text={block.text} />
              </blockquote>
            );
          case "divider":
            return <hr key={index} className="my-3 border-line" />;
          default:
            return (
              <p key={index} className="leading-relaxed whitespace-pre-line">
                <Inline text={block.text} />
              </p>
            );
        }
      })}
    </div>
  );
}
