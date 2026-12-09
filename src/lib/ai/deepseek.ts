/**
 * Server-only DeepSeek client.
 *
 * DeepSeek exposes an OpenAI-compatible Chat Completions API:
 *   POST {DEEPSEEK_BASE_URL}/chat/completions   (Authorization: Bearer)
 * Current models: deepseek-flash (fast, default) and deepseek-v4-pro.
 * Thinking mode is ON by default on these models; the assistant keeps
 * it disabled unless DEEPSEEK_THINKING=enabled so replies stay snappy.
 *
 * Two entry points:
 *   - `streamDeepSeek` streams deltas as they are generated (chat UI path)
 *   - `callDeepSeek` returns the whole answer (non-streaming callers)
 *
 * Sign-up: https://platform.deepseek.com/ → API keys.
 * Docs: https://api-docs.deepseek.com/
 */
import "server-only";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export function deepseekConfigured(): boolean {
  return Boolean(process.env.DEEPSEEK_API_KEY);
}

function model(): string {
  return process.env.DEEPSEEK_MODEL ?? "deepseek-flash";
}

function baseUrl(): string {
  const raw = process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com";
  return raw.replace(/\/+$/, "");
}

function thinkingEnabled(): boolean {
  return (process.env.DEEPSEEK_THINKING ?? "disabled").toLowerCase() === "enabled";
}

function requestBody(messages: ChatMessage[], maxTokens: number, stream: boolean) {
  return {
    model: model(),
    messages,
    max_tokens: maxTokens,
    stream,
    // Thinking is enabled by default on current DeepSeek models; it costs
    // seconds the chat widget does not have, so keep it off unless the
    // deployment explicitly opts in.
    thinking: { type: thinkingEnabled() ? "enabled" : "disabled" },
  };
}

function headers(): Record<string, string> {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
  };
}

/**
 * Links a caller's cancellation signal to an internal controller and adds
 * an overall timeout, without leaking listeners or timers.
 */
function abortGuard(signal: AbortSignal | undefined, timeoutMs: number) {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", onAbort, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return {
    signal: controller.signal,
    cleanup() {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    },
  };
}

/**
 * Streams an answer token by token. Yields only the incremental text;
 * reasoning traces (`reasoning_content`) and keep-alive frames are
 * ignored. Throws on HTTP errors, timeouts or an empty stream — the caller
 * falls back to another provider or the local engine.
 */
export async function* streamDeepSeek(
  messages: ChatMessage[],
  options: { maxTokens?: number; timeoutMs?: number; signal?: AbortSignal } = {},
): AsyncGenerator<string> {
  const guard = abortGuard(options.signal, options.timeoutMs ?? 90_000);
  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;

  try {
    const res = await fetch(`${baseUrl()}/chat/completions`, {
      method: "POST",
      headers: { ...headers(), Accept: "text/event-stream" },
      body: JSON.stringify(requestBody(messages, options.maxTokens ?? 1800, true)),
      signal: guard.signal,
    });
    if (!res.ok || !res.body) {
      const detail = await res.text().catch(() => "");
      throw new Error(`DeepSeek responded ${res.status} ${detail.slice(0, 200)}`);
    }

    reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let newline = buffer.indexOf("\n");
      while (newline >= 0) {
        const line = buffer.slice(0, newline).replace(/\r$/, "");
        buffer = buffer.slice(newline + 1);
        for (const delta of deltasFromLine(line)) yield delta;
        newline = buffer.indexOf("\n");
      }
    }

    buffer += decoder.decode();
    if (buffer.trim()) {
      for (const delta of deltasFromLine(buffer)) yield delta;
    }
  } finally {
    guard.cleanup();
    if (reader) {
      try {
        reader.releaseLock();
      } catch {
        // Reader already released/errored — nothing to clean up.
      }
    }
  }
}

/** Extracts the assistant text delta from one SSE `data:` line. */
function deltasFromLine(line: string): string[] {
  if (!line.startsWith("data:")) return [];
  const payload = line.slice(5).trim();
  if (!payload || payload === "[DONE]") return [];
  try {
    const data = JSON.parse(payload) as {
      choices?: Array<{ delta?: { content?: string | null } }>;
    };
    const content = data.choices?.[0]?.delta?.content;
    return content ? [content] : [];
  } catch {
    // Partial or malformed frame: skip it rather than abort the answer.
    return [];
  }
}

/**
 * One non-streaming chat completion. Returns the assistant message text.
 * Throws on HTTP errors, timeouts or empty content — callers fall back.
 */
export async function callDeepSeek(
  messages: ChatMessage[],
  options: { maxTokens?: number; timeoutMs?: number } = {},
): Promise<string> {
  const res = await fetch(`${baseUrl()}/chat/completions`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(requestBody(messages, options.maxTokens ?? 1600, false)),
    signal: AbortSignal.timeout(options.timeoutMs ?? 28_000),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`DeepSeek responded ${res.status} ${detail.slice(0, 200)}`);
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const reply = data.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error("DeepSeek returned an empty reply");
  return reply;
}
