/**
 * A small, safe Markdown subset renderer for assistant replies.
 *
 * Models answer in Markdown (bold, headings, numbered steps, links). The
 * chat bubble should look typographically correct rather than showing raw
 * asterisks, but assistant output is untrusted input, so this parser turns
 * text into plain React nodes — never HTML — and only allows http(s) links.
 *
 * Streaming-friendly: an unfinished marker (a lone `**`) simply renders as
 * text until the closing marker arrives, so nothing flickers or breaks
 * mid-answer.
 */

export type InlineNode =
  | { type: "text"; value: string }
  | { type: "strong"; value: string }
  | { type: "em"; value: string }
  | { type: "code"; value: string }
  | { type: "link"; text: string; href: string };

export type Block =
  | { type: "paragraph"; text: string }
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "list"; ordered: boolean; start: number; items: string[] }
  | { type: "quote"; text: string }
  | { type: "divider" };

/** Only absolute http(s) URLs are ever linked. */
export function safeHref(raw: string): string | null {
  const url = raw.trim();
  if (!/^https?:\/\//i.test(url)) return null;
  // Reject whitespace and control characters that could break an href.
  if (/[\s\u0000-\u001f]/.test(url)) return null;
  return url;
}

const RULES: Array<{ re: RegExp; node: (m: RegExpExecArray) => InlineNode }> = [
  {
    re: /`([^`\n]+)`/y,
    node: (m) => ({ type: "code", value: m[1] ?? "" }),
  },
  {
    re: /\*\*([^*\n]+)\*\*/y,
    node: (m) => ({ type: "strong", value: m[1] ?? "" }),
  },
  {
    re: /__([^_\n]+)__/y,
    node: (m) => ({ type: "strong", value: m[1] ?? "" }),
  },
  {
    re: /\[([^\]\n]+)\]\(([^)\s]+)\)/y,
    node: (m) => {
      const href = safeHref(m[2] ?? "");
      const text = m[1] ?? "";
      return href ? { type: "link", text, href } : { type: "text", value: m[0] };
    },
  },
  {
    // Bare URL: must end on a non-punctuation character so trailing
    // sentence punctuation stays in the surrounding text.
    re: /(https?:\/\/[^\s<>()]*[^\s<>().,;:!?'"\]]+)/y,
    node: (m) => {
      const href = safeHref(m[1] ?? "");
      return href
        ? { type: "link", text: m[1] ?? href, href }
        : { type: "text", value: m[0] };
    },
  },
  {
    re: /\*([^*\n]+)\*/y,
    node: (m) => ({ type: "em", value: m[1] ?? "" }),
  },
  {
    re: /_([^_\n]+)_/y,
    node: (m) => ({ type: "em", value: m[1] ?? "" }),
  },
];

/** Tokenises inline Markdown at one line/paragraph level. */
export function parseInline(text: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let buffer = "";
  const flush = () => {
    if (buffer) {
      nodes.push({ type: "text", value: buffer });
      buffer = "";
    }
  };

  let pos = 0;
  while (pos < text.length) {
    let matched = false;
    for (const rule of RULES) {
      rule.re.lastIndex = pos;
      const m = rule.re.exec(text);
      if (m && m.index === pos && m[0].length > 0) {
        flush();
        nodes.push(rule.node(m));
        pos += m[0].length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      buffer += text[pos];
      pos += 1;
    }
  }
  flush();
  return nodes;
}

const HEADING = /^(#{1,3})\s+(.*)$/;
const DIVIDER = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;
const BULLET = /^\s*[-*•]\s+(.+)$/;
const ORDERED = /^\s*(\d{1,3})[.)]\s+(.+)$/;
const QUOTE = /^\s*>\s?(.*)$/;

/**
 * Splits a full answer into block elements. Paragraph lines keep their
 * line breaks (rendered with `whitespace-pre-line`) because legal drafts
 * and address blocks depend on them.
 */
export function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  const lines = text.replace(/\r\n?/g, "\n").split("\n");

  let paragraph: string[] = [];
  let quote: string[] = [];
  let list: { ordered: boolean; start: number; items: string[] } | null = null;

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ type: "paragraph", text: paragraph.join("\n") });
      paragraph = [];
    }
  };
  const flushQuote = () => {
    if (quote.length > 0) {
      blocks.push({ type: "quote", text: quote.join("\n") });
      quote = [];
    }
  };
  const flushList = () => {
    if (list) {
      blocks.push({
        type: "list",
        ordered: list.ordered,
        start: list.start,
        items: list.items,
      });
      list = null;
    }
  };
  const flushAll = () => {
    flushParagraph();
    flushQuote();
    flushList();
  };

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, "");
    if (!line.trim()) {
      flushAll();
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      flushAll();
      const level = Math.min(3, Math.max(1, heading[1]?.length ?? 1)) as 1 | 2 | 3;
      blocks.push({ type: "heading", level, text: heading[2] ?? "" });
      continue;
    }

    if (DIVIDER.test(line)) {
      flushAll();
      blocks.push({ type: "divider" });
      continue;
    }

    const bullet = BULLET.exec(line);
    if (bullet) {
      flushParagraph();
      flushQuote();
      if (!list || list.ordered) {
        flushList();
        list = { ordered: false, start: 1, items: [] };
      }
      list.items.push(bullet[1] ?? "");
      continue;
    }

    const ordered = ORDERED.exec(line);
    if (ordered) {
      flushParagraph();
      flushQuote();
      if (!list || !list.ordered) {
        flushList();
        list = { ordered: true, start: Number(ordered[1] ?? 1), items: [] };
      }
      list.items.push(ordered[2] ?? "");
      continue;
    }

    const quoted = QUOTE.exec(line);
    if (quoted) {
      flushParagraph();
      flushList();
      quote.push(quoted[1] ?? "");
      continue;
    }

    // Plain text: a continuation of the paragraph, or the paragraph start.
    flushQuote();
    flushList();
    paragraph.push(line);
  }

  flushAll();
  return blocks;
}
