/**
 * Server-only DeepSeek client.
 *
 * DeepSeek exposes an OpenAI-compatible Chat Completions API:
 *   POST {DEEPSEEK_BASE_URL}/chat/completions   (Authorization: Bearer)
 * Current models: deepseek-flash (fast, default) and deepseek-v4-pro.
 * Thinking mode is ON by default on these models; the assistant keeps
 * it disabled unless DEEPSEEK_THINKING=enabled so replies stay inside
 * the server-action window.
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
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: model(),
      messages,
      max_tokens: options.maxTokens ?? 1600,
      stream: false,
      // Thinking is enabled by default on current DeepSeek models; it
      // costs seconds the chat widget does not have, so keep it off
      // unless explicitly opted in.
      thinking: { type: thinkingEnabled() ? "enabled" : "disabled" },
    }),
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
