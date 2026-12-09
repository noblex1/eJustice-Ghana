import { describe, expect, it } from "vitest";
import {
  chunkForTyping,
  createEventParser,
  encodeEvent,
  sourceHost,
  type AssistantStreamEvent,
} from "@/lib/ai/chat-protocol";
import { createRateLimiter } from "@/lib/ai/rate-limit";

describe("streaming wire protocol", () => {
  it("round-trips every event type", () => {
    const events: AssistantStreamEvent[] = [
      { type: "status", text: "Checking Ghanaian law…" },
      {
        type: "sources",
        sources: [
          {
            label: "Rent Act, 1963 — s 17",
            url: "https://ghalii.org/x",
            kind: "legislation",
          },
        ],
      },
      { type: "delta", text: "Hello" },
      { type: "suggestions", suggestions: ["Ask more"] },
      { type: "error", text: "Interrupted" },
      { type: "done" },
    ];
    const wire = events.map(encodeEvent).join("");
    const parser = createEventParser();
    expect(parser.push(wire)).toEqual(events);
  });

  it("reassembles events split across network chunks", () => {
    const wire = encodeEvent({ type: "delta", text: "Ghana" });
    const parser = createEventParser();

    // Split in the middle of the JSON payload, then mid-terminator.
    const chunks = [
      wire.slice(0, 9),
      wire.slice(9, 20),
      wire.slice(20, -1),
      wire.slice(-1),
    ];
    const events = chunks.flatMap((chunk) => parser.push(chunk));

    expect(events).toEqual([{ type: "delta", text: "Ghana" }]);
  });

  it("handles CRLF line endings and multiple frames per chunk", () => {
    const wire =
      'data: {"type":"delta","text":"one"}\r\n\r\ndata: {"type":"delta","text":"two"}\r\n\r\n';
    const parser = createEventParser();
    expect(parser.push(wire)).toEqual([
      { type: "delta", text: "one" },
      { type: "delta", text: "two" },
    ]);
  });

  it("ignores heartbeats and malformed frames instead of throwing", () => {
    const parser = createEventParser();
    const events = parser.push(
      ': keep-alive\n\ndata: not-json\n\ndata: {"type":"done"}\n\n',
    );
    expect(events).toEqual([{ type: "done" }]);
  });

  it("flushes a final frame that arrived without a blank line", () => {
    const parser = createEventParser();
    expect(parser.push('data: {"type":"delta","text":"tail"}')).toEqual([]);
    expect(parser.flush()).toEqual([{ type: "delta", text: "tail" }]);
  });

  it("drops unknown event shapes", () => {
    const parser = createEventParser();
    expect(parser.push('data: {"type":"mystery"}\n\n')).toEqual([]);
  });
});

describe("typing chunks", () => {
  it("preserves the exact text of a prose answer", () => {
    const text =
      "Filing through eJustice Ghana works in six steps:\n\n1. Create your account.\n2. Apply.\n";
    const chunks = chunkForTyping(text);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.join("")).toBe(text);
  });

  it("preserves draft address blocks with newlines", () => {
    const text = "IN THE HIGH COURT OF JUSTICE\nACCRA\nSUIT NO. [ ]\n\nBETWEEN";
    expect(chunkForTyping(text, 12).join("")).toBe(text);
  });

  it("returns nothing for empty text and keeps whitespace-only text", () => {
    expect(chunkForTyping("")).toEqual([]);
    expect(chunkForTyping("   \n").join("")).toBe("   \n");
  });
});

describe("source hostname", () => {
  it("strips www and falls back for invalid URLs", () => {
    expect(sourceHost("https://www.ghalii.org/akn/gh/act/1963/17")).toBe("ghalii.org");
    expect(sourceHost("not a url")).toBe("ghalii.org");
  });
});

describe("assistant rate limiter", () => {
  it("allows up to the limit, then reports when a slot frees", () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 1_000 });
    expect(limiter.check("1.2.3.4", 0).allowed).toBe(true);
    expect(limiter.check("1.2.3.4", 10).allowed).toBe(true);

    const blocked = limiter.check("1.2.3.4", 20);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBe(980);

    expect(limiter.check("1.2.3.4", 1_005).allowed).toBe(true);
  });

  it("tracks clients independently", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000 });
    expect(limiter.check("a", 0).allowed).toBe(true);
    expect(limiter.check("b", 0).allowed).toBe(true);
    expect(limiter.check("a", 1).allowed).toBe(false);
  });

  it("evicts keys so unique addresses cannot grow memory", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000, maxKeys: 2 });
    limiter.check("a", 0);
    limiter.check("b", 1);
    limiter.check("c", 2); // evicts "a"
    expect(limiter.check("a", 3).allowed).toBe(true);
  });
});
