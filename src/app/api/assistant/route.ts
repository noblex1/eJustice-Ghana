/**
 * Streaming endpoint for the public AI assistant.
 *
 * Returns a Server-Sent Events stream so the widget can render the answer
 * as it is generated (status → sources → tokens → follow-ups). The
 * non-streaming `askAssistantAction` remains available for any caller that
 * needs a single JSON reply.
 */
import { answerAssistantStream } from "@/lib/assistant";
import { encodeEvent } from "@/lib/ai/chat-protocol";
import { assistantRequestSchema } from "@/lib/ai/chat-schema";
import { createRateLimiter } from "@/lib/ai/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Chat turns cost provider credit; throttle per client address. */
const limiter = createRateLimiter({ limit: 20, windowMs: 5 * 60_000 });

const MAX_BODY_BYTES = 64_000;

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return (
    first ||
    request.headers.get("x-real-ip") ||
    request.headers.get("cf-connecting-ip") ||
    "anonymous"
  );
}

export async function POST(request: Request): Promise<Response> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return json({ error: "Send a JSON body." }, 415);
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return json({ error: "That message is too long." }, 413);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return json({ error: "The request could not be read." }, 400);
  }

  const parsed = assistantRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Please type a short question (up to 2000 characters) and I will do my best to help.",
      },
      400,
    );
  }

  const gate = limiter.check(clientKey(request));
  if (!gate.allowed) {
    const response = json(
      {
        error:
          "You are asking questions very quickly. Please wait a moment and try again.",
      },
      429,
    );
    response.headers.set(
      "Retry-After",
      String(Math.max(1, Math.ceil(gate.retryAfterMs / 1000))),
    );
    return response;
  }

  // Abort provider work when the visitor closes the panel or presses Stop.
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  request.signal.addEventListener("abort", onAbort, { once: true });

  const encoder = new TextEncoder();
  let closed = false;

  const stream = new ReadableStream<Uint8Array>({
    async start(streamController) {
      const send = (event: Parameters<typeof encodeEvent>[0]) => {
        if (closed || controller.signal.aborted) return;
        try {
          streamController.enqueue(encoder.encode(encodeEvent(event)));
        } catch {
          closed = true;
        }
      };

      try {
        for await (const event of answerAssistantStream(
          parsed.data.question,
          parsed.data.history ?? [],
          { signal: controller.signal },
        )) {
          if (closed || controller.signal.aborted) break;
          send(event);
        }
      } catch (error) {
        console.error("[assistant] stream route failed:", error);
        send({
          type: "error",
          text: "Sorry — I could not answer just now. Please try again in a moment.",
        });
        send({ type: "done" });
      } finally {
        request.signal.removeEventListener("abort", onAbort);
        if (!closed) {
          closed = true;
          try {
            streamController.close();
          } catch {
            // Already closed by cancellation.
          }
        }
      }
    },
    cancel() {
      closed = true;
      controller.abort();
      request.signal.removeEventListener("abort", onAbort);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      // Prevent reverse proxies (nginx) from buffering the token stream.
      "X-Accel-Buffering": "no",
    },
  });
}
