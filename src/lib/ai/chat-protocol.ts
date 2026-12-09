/**
 * Wire protocol for the streaming assistant.
 *
 * The chat widget speaks to `POST /api/assistant` over a Server-Sent
 * Events stream: each event is one JSON object on a `data:` line, so the
 * answer arrives token by token exactly like a modern AI chat instead of
 * appearing all at once.
 *
 * This module is deliberately dependency-free and pure: the same encoder
 * runs on the server and the same incremental parser runs in the browser,
 * and both are covered by unit tests (including chunks split mid-line).
 */

export interface SourceChip {
  label: string;
  url: string;
  kind: "legislation" | "judgment";
}

export type AssistantStreamEvent =
  /** A progress line shown while the answer is being prepared. */
  | { type: "status"; text: string }
  /** Cited GhaLII sources, emitted before the first token. */
  | { type: "sources"; sources: SourceChip[] }
  /** A piece of the answer. Concatenating every delta yields the reply. */
  | { type: "delta"; text: string }
  /** Follow-up prompt chips for the next turn. */
  | { type: "suggestions"; suggestions: string[] }
  /** Non-fatal problem (interrupted stream, blank question). */
  | { type: "error"; text: string }
  /** Terminal event. */
  | { type: "done" };

/** One SSE frame. Blank line terminates the event per the spec. */
export function encodeEvent(event: AssistantStreamEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

/** Number of characters a reply is capped at, to protect the UI and costs. */
export const MAX_STREAM_CHARS = 12_000;

function isEvent(value: unknown): value is AssistantStreamEvent {
  if (!value || typeof value !== "object") return false;
  const type = (value as { type?: unknown }).type;
  if (typeof type !== "string") return false;
  switch (type) {
    case "status":
    case "error":
      return typeof (value as { text?: unknown }).text === "string";
    case "delta":
      return typeof (value as { text?: unknown }).text === "string";
    case "sources":
      return Array.isArray((value as { sources?: unknown }).sources);
    case "suggestions":
      return Array.isArray((value as { suggestions?: unknown }).suggestions);
    case "done":
      return true;
    default:
      return false;
  }
}

export interface EventParser {
  /** Feed a decoded chunk; returns every event completed by it. */
  push(chunk: string): AssistantStreamEvent[];
  /** Drain a trailing frame that arrived without its blank-line terminator. */
  flush(): AssistantStreamEvent[];
}

/**
 * Incremental SSE parser. Handles frames split across network chunks,
 * CRLF terminators, comment/heartbeat lines and malformed JSON (skipped
 * rather than thrown, so one bad frame cannot kill an answer).
 */
export function createEventParser(): EventParser {
  let buffer = "";

  function drain(final: boolean): AssistantStreamEvent[] {
    const events: AssistantStreamEvent[] = [];
    // Normalise CRLF once per call so frame boundaries line up.
    buffer = buffer.replace(/\r\n/g, "\n");

    let index = buffer.indexOf("\n\n");
    while (index >= 0) {
      const frame = buffer.slice(0, index);
      buffer = buffer.slice(index + 2);
      const event = parseFrame(frame);
      if (event) events.push(event);
      index = buffer.indexOf("\n\n");
    }

    if (final && buffer.trim().length > 0) {
      const event = parseFrame(buffer);
      if (event) events.push(event);
      buffer = "";
    }
    return events;
  }

  return {
    push: (chunk) => {
      if (!chunk) return [];
      buffer += chunk;
      return drain(false);
    },
    flush: () => drain(true),
  };
}

function parseFrame(frame: string): AssistantStreamEvent | null {
  const dataLines: string[] = [];
  for (const rawLine of frame.split("\n")) {
    const line = rawLine.trimEnd();
    if (!line || line.startsWith(":")) continue; // heartbeat/comment
    if (!line.startsWith("data:")) continue;
    dataLines.push(line.slice(5).trimStart());
  }
  if (dataLines.length === 0) return null;
  const payload = dataLines.join("\n");
  if (payload === "[DONE]") return { type: "done" };
  try {
    const parsed: unknown = JSON.parse(payload);
    return isEvent(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Splits final text into natural typing chunks. Used for providers that
 * cannot stream (and for the deterministic local engine) so those answers
 * still arrive piece by piece instead of landing in one block.
 *
 * Guarantees `chunks.join("") === text` — no word, space or newline is
 * lost or duplicated.
 */
export function chunkForTyping(text: string, maxChars = 24): string[] {
  if (!text) return [];
  const tokens = text.match(/\S+\s*/g);
  if (!tokens) return [text];

  const chunks: string[] = [];
  let current = "";
  for (const token of tokens) {
    current += token;
    if (current.length >= maxChars) {
      chunks.push(current);
      current = "";
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/** Hostname shown under a source chip; falls back to the raw URL. */
export function sourceHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "ghalii.org";
  }
}
