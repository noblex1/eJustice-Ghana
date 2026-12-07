import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * End-to-end engine tests with the network mocked at the fetch boundary:
 * DeepSeek is the preferred provider, answers are grounded in GhaLII
 * material retrieved through the Laws.Africa knowledge base, and every
 * failure degrades gracefully to the local deterministic engine.
 */
vi.mock("server-only", () => ({}));

const fetchMock = vi.fn();

const okJson = (data: unknown) => ({
  ok: true,
  status: 200,
  json: async () => data,
  text: async () => "",
});

const rentActPortion = {
  content: {
    text: "17. A landlord shall not determine the tenancy except by notice given in the prescribed form.",
  },
  metadata: {
    title: "Rent Act, 1963",
    frbr_doctype: "act",
    frbr_place: "gh",
    public_url: "https://ghalii.org/akn/gh/act/1963/17",
    portion_title: "Section 17 — Determination of tenancies",
    portion_public_url: "https://ghalii.org/akn/gh/act/1963/17#sec_17",
  },
  score: 0.42,
};

const RESEARCH_QUESTION = "What does Ghana's Rent Act say about notices to quit?";

/** Fresh module state per test (caches reset with the module registry). */
async function freshAnswerAssistant() {
  const mod = await import("@/lib/assistant");
  return mod.answerAssistant;
}

beforeEach(() => {
  vi.resetModules();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete process.env.DEEPSEEK_API_KEY;
  delete process.env.LAWSAFRICA_API_TOKEN;
  delete process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
});

describe("DeepSeek + GhaLII grounding (preferred path)", () => {
  it("answers through DeepSeek with retrieved Ghanaian sources cited", async () => {
    process.env.DEEPSEEK_API_KEY = "sk-test";
    process.env.LAWSAFRICA_API_TOKEN = "la-test";

    const deepseekCalls: Array<{ url: string; body: Record<string, unknown> }> = [];
    const kbRetrieveCalls: Array<{ url: string; body: Record<string, unknown> }> = [];

    fetchMock.mockImplementation(async (url: unknown, init?: RequestInit) => {
      const href = String(url);
      if (href.includes("/ai/v1/knowledge-bases/legislation-gh/retrieve")) {
        kbRetrieveCalls.push({ url: href, body: JSON.parse(String(init?.body)) });
        return okJson({ results: [rentActPortion] });
      }
      if (href.includes("/ai/v1/knowledge-bases")) {
        return okJson({
          results: [
            { code: "legislation-gh", name: "Ghana Legislation", description: "Ghana" },
            { code: "judgments-gh", name: "Ghana Judgments", description: "Ghana" },
          ],
        });
      }
      if (href.includes("api.deepseek.com/chat/completions")) {
        deepseekCalls.push({ url: href, body: JSON.parse(String(init?.body)) });
        return okJson({
          choices: [{ message: { content: "Under the Rent Act a tenancy ends by notice.\n\nSources: https://ghalii.org/akn/gh/act/1963/17#sec_17" } }],
        });
      }
      throw new Error(`unexpected fetch: ${href}`);
    });

    const answerAssistant = await freshAnswerAssistant();
    const reply = await answerAssistant(RESEARCH_QUESTION);

    // DeepSeek was the provider that answered.
    expect(deepseekCalls).toHaveLength(1);
    expect(deepseekCalls[0]!.url).toContain("https://api.deepseek.com/chat/completions");

    // Request shape: current model, thinking disabled for latency.
    const body = deepseekCalls[0]!.body as {
      model: string;
      thinking: { type: string };
      messages: Array<{ role: string; content: string }>;
    };
    expect(body.model).toBe("deepseek-flash");
    expect(body.thinking.type).toBe("disabled");
    expect(body.messages[0]!.role).toBe("system");
    expect(body.messages.at(-1)!.content).toBe(RESEARCH_QUESTION);

    // The Ghana research context reached the system prompt, with citation
    // rules and the retrieved provision.
    const system = body.messages[0]!.content;
    expect(system).toContain("LEGAL RESEARCH CONTEXT");
    expect(system).toContain("Rent Act, 1963 — Section 17 — Determination of tenancies");
    expect(system).toContain("https://ghalii.org/akn/gh/act/1963/17#sec_17");
    expect(system).toContain("never invent citations");

    // The live service context (real fees) is still present.
    expect(system).toContain("LIVE SERVICE CONTEXT");

    // The reply carries citable source chips for the widget.
    expect(reply.kind).toBe("info");
    expect(reply.sources?.[0]?.url).toContain("#sec_17");
    expect(reply.sources?.[0]?.label).toContain("Rent Act, 1963");

    // Retrieval used the Ghana knowledge base with current-principal filters.
    expect(kbRetrieveCalls[0]!.url).toContain("/knowledge-bases/legislation-gh/retrieve");
    const filters = kbRetrieveCalls[0]!.body as { filters: Record<string, unknown>; top_k: number };
    expect(filters.filters.principal).toBe(true);
    expect(filters.filters.repealed).toBe(false);
    expect(filters.filters.frbr_place).toBe("gh");
    expect(filters.top_k).toBeLessThanOrEqual(4);
  });

  it("keeps answering through DeepSeek when the knowledge base is unreachable", async () => {
    process.env.DEEPSEEK_API_KEY = "sk-test";
    process.env.LAWSAFRICA_API_TOKEN = "la-test";

    fetchMock.mockImplementation(async (url: unknown) => {
      const href = String(url);
      if (href.includes("api.deepseek.com/chat/completions")) {
        return okJson({ choices: [{ message: { content: "General information only." } }] });
      }
      return { ok: false, status: 503, json: async () => ({}), text: async () => "" };
    });

    const answerAssistant = await freshAnswerAssistant();
    const reply = await answerAssistant(RESEARCH_QUESTION);

    expect(reply.reply).toBe("General information only.");
    expect(reply.sources ?? []).toHaveLength(0);
    // The system prompt must not claim research context it does not have.
    // (The base prompt still *mentions* the mechanism; the injected block is
    // what must be absent.)
    const call = fetchMock.mock.calls.find((c) => String(c[0]).includes("api.deepseek.com"));
    const sent = JSON.parse(String((call?.[1] as RequestInit | undefined)?.body)) as {
      messages: Array<{ content: string }>;
    };
    expect(sent.messages[0]!.content).not.toContain("[LEGISLATION 1]");
    expect(sent.messages[0]!.content).not.toContain("Source URL:");
    expect(sent.messages[0]!.content).not.toContain("retrieved from Ghana Legal Information Institute");
  });
});

describe("fallbacks", () => {
  it("answers from the local engine when no provider is configured", async () => {
    const answerAssistant = await freshAnswerAssistant();
    const reply = await answerAssistant("What does it cost to file a case?");

    expect(reply.kind).toBe("info");
    expect(reply.reply).toContain("fee structure");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("falls back to the local engine when DeepSeek fails", async () => {
    process.env.DEEPSEEK_API_KEY = "sk-test";
    fetchMock.mockResolvedValue({ ok: false, status: 500, json: async () => ({}), text: async () => "boom" });

    const answerAssistant = await freshAnswerAssistant();
    const reply = await answerAssistant("What does it cost to file a case?");

    // Local engine picked up the turn with the live fee table.
    expect(reply.reply).toContain("fee structure");
    expect(reply.sources).toBeUndefined();
  });

  it("does not burn knowledge-base quota on greetings or fee questions", async () => {
    process.env.DEEPSEEK_API_KEY = "sk-test";
    process.env.LAWSAFRICA_API_TOKEN = "la-test";
    fetchMock.mockImplementation(async (url: unknown) => {
      if (String(url).includes("api.deepseek.com/chat/completions")) {
        return okJson({ choices: [{ message: { content: "Hello, how can I help?" } }] });
      }
      throw new Error("no knowledge-base call expected");
    });

    const answerAssistant = await freshAnswerAssistant();
    const greeting = await answerAssistant("Hello there, good morning");
    const fees = await answerAssistant("What does it cost to file a case?");

    expect(greeting.reply).toContain("Hello");
    expect(fees.reply).toContain("Hello, how can I help?");
    expect(fetchMock.mock.calls.filter((c) => String(c[0]).includes("knowledge-bases"))).toHaveLength(0);
  });
});
