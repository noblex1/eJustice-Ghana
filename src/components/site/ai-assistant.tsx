"use client";

/**
 * Floating AI assistant widget (public pages).
 *
 * Speaks to the streaming endpoint `POST /api/assistant`, so answers are
 * rendered token by token — status line, citations, then the reply typing
 * itself out — with a stop control, copy, regenerate and follow-up chips.
 * `role="log"` keeps the transcript readable to screen readers while the
 * visual stream updates.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  ArrowDown,
  BookOpen,
  Check,
  Copy,
  RotateCcw,
  Scale,
  Send,
  Square,
  SquarePen,
  X,
} from "lucide-react";
import { AssistantMarkdown } from "@/components/site/assistant-markdown";
import {
  createEventParser,
  sourceHost,
  type AssistantStreamEvent,
  type SourceChip,
} from "@/lib/ai/chat-protocol";
import { cn } from "@/lib/utils";

interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceChip[];
  streaming?: boolean;
  stopped?: boolean;
}

interface HistoryItem {
  role: "user" | "assistant";
  content: string;
}

const WELCOME_ID = "welcome";

const WELCOME: ChatEntry = {
  id: WELCOME_ID,
  role: "assistant",
  content:
    "Hello — I am Denning, your eJustice Ghana assistant. I can explain Ghana's courts, our filing service and fees, research questions of Ghanaian law with citations, and prepare clearly-labelled draft documents. I am not a lawyer and cannot give legal advice.\n\nWhat would you like to know?",
};

const INITIAL_SUGGESTIONS = [
  "What does it cost to file a case?",
  "How do I file a case online?",
  "What does the Rent Act say about notice to quit?",
  "Draft a statement of claim",
];

let sequence = 0;
function uid(): string {
  sequence += 1;
  return `msg-${Date.now().toString(36)}-${sequence}`;
}

export function AiAssistant() {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<ChatEntry[]>([WELCOME]);
  const [suggestions, setSuggestions] = useState<string[]>(INITIAL_SUGGESTIONS);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const bodyRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "auto") => {
    const el = bodyRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  /* Escape closes the panel; leaving the page stops generation. */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  /* Follow the stream only while the reader is at the bottom. */
  useEffect(() => {
    if (open && atBottom) scrollToBottom();
  }, [open, entries, status, pending, suggestions, atBottom, scrollToBottom]);

  /*
   * Token streaming and chip wrapping both change the content height after
   * a render, so observe the transcript itself: as long as the reader is at
   * the bottom, every growth (new token, wrapped chips, sources block) keeps
   * the newest line in view.
   */
  useEffect(() => {
    if (!open || !atBottom) return;
    const content = contentRef.current;
    if (!content || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => scrollToBottom());
    observer.observe(content);
    return () => observer.disconnect();
  }, [open, atBottom, scrollToBottom]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  /* Auto-grow the composer, capped so the transcript keeps its space. */
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input, open]);

  const historyFrom = useCallback(
    (list: ChatEntry[]): HistoryItem[] =>
      list
        .filter(
          (entry) =>
            entry.id !== WELCOME_ID &&
            !entry.streaming &&
            entry.content.trim().length > 0,
        )
        // Context, not a transcript: keep the last few turns and trim very
        // long answers so the request always stays inside the server's
        // history limits, however long the conversation runs.
        .slice(-10)
        .map((entry) => ({
          role: entry.role,
          content: entry.content.slice(0, 6_000),
        })),
    [],
  );

  const runStream = useCallback(async (question: string, history: HistoryItem[]) => {
    const assistantId = uid();
    setEntries((prev) => [
      ...prev,
      { id: uid(), role: "user", content: question },
      { id: assistantId, role: "assistant", content: "", streaming: true },
    ]);
    setSuggestions([]);
    setStatus("");
    setPending(true);
    setAtBottom(true);

    const patch = (fn: (entry: ChatEntry) => ChatEntry) =>
      setEntries((prev) =>
        prev.map((entry) => (entry.id === assistantId ? fn(entry) : entry)),
      );

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const detail = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(detail?.error ?? "The assistant is unavailable right now.");
      }
      if (!response.body) throw new Error("The assistant returned no answer.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      const parser = createEventParser();

      const apply = (events: AssistantStreamEvent[]) => {
        for (const event of events) {
          switch (event.type) {
            case "status":
              setStatus(event.text);
              break;
            case "sources":
              patch((entry) => ({ ...entry, sources: event.sources }));
              break;
            case "delta":
              patch((entry) => ({ ...entry, content: entry.content + event.text }));
              break;
            case "suggestions":
              setSuggestions(event.suggestions);
              break;
            case "error":
              patch((entry) => ({ ...entry, content: entry.content + event.text }));
              break;
            default:
              break;
          }
        }
      };

      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        const text = decoder.decode(value, { stream: true });
        if (text) apply(parser.push(text));
      }
      const tail = decoder.decode();
      if (tail) apply(parser.push(tail));
      apply(parser.flush());
    } catch (error) {
      if (controller.signal.aborted) {
        patch((entry) => ({ ...entry, stopped: true }));
      } else {
        const message =
          error instanceof Error && error.message
            ? error.message
            : "Something went wrong. Please try again in a moment.";
        patch((entry) => ({
          ...entry,
          content: entry.content ? `${entry.content}\n\n${message}` : message,
          stopped: entry.content.length > 0,
        }));
      }
    } finally {
      abortRef.current = null;
      patch((entry) => ({ ...entry, streaming: false }));
      setPending(false);
      setStatus("");
    }
  }, []);

  const send = useCallback(
    (raw: string) => {
      const question = raw.trim();
      if (!question || pending) return;
      const history = historyFrom(entries);
      setInput("");
      void runStream(question, history);
    },
    [entries, historyFrom, pending, runStream],
  );

  const regenerate = useCallback(() => {
    if (pending) return;
    const lastUserIndex = entries.map((entry) => entry.role).lastIndexOf("user");
    if (lastUserIndex < 0) return;
    const question = entries[lastUserIndex]?.content ?? "";
    if (!question.trim()) return;
    const history = historyFrom(entries.slice(0, lastUserIndex));
    setEntries((prev) => prev.slice(0, lastUserIndex));
    void runStream(question, history);
  }, [entries, historyFrom, pending, runStream]);

  const startNewChat = useCallback(() => {
    abortRef.current?.abort();
    setEntries([WELCOME]);
    setSuggestions(INITIAL_SUGGESTIONS);
    setInput("");
    setStatus("");
    setPending(false);
    setAtBottom(true);
  }, []);

  const copy = useCallback((entry: ChatEntry) => {
    if (!navigator.clipboard?.writeText) return;
    void navigator.clipboard.writeText(entry.content).then(() => {
      setCopiedId(entry.id);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopiedId(null), 1800);
    });
  }, []);

  const lastUserIndex = useMemo(
    () => entries.map((entry) => entry.role).lastIndexOf("user"),
    [entries],
  );
  const lastAssistantIndex = useMemo(
    () => entries.map((entry) => entry.role).lastIndexOf("assistant"),
    [entries],
  );

  return (
    <>
      {/* Floating launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ask Denning - AI legal assistant"
          className="group animate-pulse-soft fixed right-5 bottom-5 z-50 flex size-16 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-gold via-gold-bright to-gold shadow-lg shadow-ink/25 transition-all duration-300 hover:scale-110 hover:shadow-xl hover:shadow-gold/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
        >
          <div className="relative size-full">
            <Image
              src="/images/chatbot.jpeg"
              alt=""
              fill
              className="object-cover"
              sizes="64px"
            />
            <span className="animate-ping-slow absolute inset-0 -m-2 rounded-full border-2 border-white/30" />
          </div>
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Ask Denning - AI legal assistant"
          className="fixed inset-x-0 bottom-0 z-50 flex h-[88dvh] flex-col overflow-hidden rounded-t-2xl border border-line bg-paper shadow-2xl shadow-ink/30 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:h-[min(660px,calc(100dvh-3rem))] sm:w-[420px] sm:rounded-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 bg-ink px-3.5 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="relative size-9 shrink-0 overflow-hidden rounded-full ring-1 ring-white/20">
                <Image
                  src="/images/chatbot.jpeg"
                  alt=""
                  fill
                  className="object-cover"
                  sizes="36px"
                />
                <span
                  className={cn(
                    "absolute right-0 bottom-0 size-2.5 rounded-full ring-2 ring-ink",
                    pending ? "bg-gold-bright" : "bg-success",
                  )}
                  aria-hidden
                />
              </span>
              <div className="min-w-0">
                <p className="truncate font-label text-[13px] font-medium tracking-[0.02em] text-white">
                  Denning
                </p>
                <p className="truncate text-[11px] leading-tight text-white/55">
                  eJustice Ghana · AI legal assistant
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={startNewChat}
                aria-label="Start a new chat"
                title="New chat"
                className="flex size-10 items-center justify-center rounded-md text-white/70 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                <SquarePen className="size-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Denning assistant"
                className="flex size-10 items-center justify-center rounded-md text-white/70 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                <X className="size-4.5" aria-hidden />
              </button>
            </div>
          </div>

          {/* Transcript */}
          <div className="relative min-h-0 flex-1">
            <div
              ref={bodyRef}
              onScroll={() => {
                const el = bodyRef.current;
                if (!el) return;
                const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
                setAtBottom(distance < 72);
              }}
              role="log"
              aria-label="Conversation with Denning"
              className="h-full overflow-y-auto overscroll-contain px-3.5 py-4 sm:px-4"
            >
              <div ref={contentRef} className="space-y-3.5">
                {entries.map((entry, index) => {
                  if (entry.role === "user") {
                    return (
                      <div key={entry.id} className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-gold/15 px-3.5 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-wrap text-ink ring-1 ring-gold/30">
                          {entry.content}
                        </div>
                      </div>
                    );
                  }

                  const isThinking = entry.streaming && entry.content.length === 0;
                  const canRegenerate =
                    !pending &&
                    index === lastAssistantIndex &&
                    lastAssistantIndex > lastUserIndex;

                  return (
                    <div key={entry.id} className="flex gap-2">
                      <span className="mt-0.5 size-7 shrink-0 overflow-hidden rounded-full bg-gold/15 ring-1 ring-line">
                        <Image
                          src="/images/chatbot.jpeg"
                          alt=""
                          width={28}
                          height={28}
                          className="size-full object-cover"
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div
                          aria-busy={entry.streaming || undefined}
                          className="rounded-2xl rounded-bl-md border border-line bg-white px-3.5 py-2.5 text-[13.5px] leading-relaxed text-ink shadow-sm"
                        >
                          {isThinking ? (
                            <div className="flex items-center gap-2 py-0.5">
                              <span className="flex items-center gap-1" aria-hidden>
                                {[0, 1, 2].map((dot) => (
                                  <span
                                    key={dot}
                                    className="animate-typing-dot size-1.5 rounded-full bg-gold/70"
                                    style={{ animationDelay: `${dot * 160}ms` }}
                                  />
                                ))}
                              </span>
                              <span className="text-[12.5px] text-muted">
                                {status || "Thinking…"}
                              </span>
                            </div>
                          ) : (
                            <>
                              <AssistantMarkdown text={entry.content} />
                              {entry.streaming && (
                                <span className="assistant-caret" aria-hidden />
                              )}
                              {entry.stopped && !entry.streaming && (
                                <p className="mt-2 text-[11px] text-muted italic">
                                  Response stopped
                                </p>
                              )}
                            </>
                          )}

                          {entry.sources && entry.sources.length > 0 && (
                            <div className="mt-3 border-t border-line/80 pt-2.5">
                              <p className="flex items-center gap-1.5 font-label text-[9.5px] font-medium tracking-[0.14em] text-muted uppercase">
                                <BookOpen className="size-3" aria-hidden />
                                Sources — GhaLII
                              </p>
                              <ul className="mt-1.5 space-y-1.5">
                                {entry.sources.map((source) => (
                                  <li key={`${entry.id}-${source.url}-${source.label}`}>
                                    <a
                                      href={source.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="group flex items-start gap-2 rounded-lg border border-line/80 bg-paper/70 px-2.5 py-1.5 transition-colors hover:border-gold/50 hover:bg-gold/5"
                                    >
                                      {source.kind === "judgment" ? (
                                        <Scale
                                          className="mt-0.5 size-3.5 shrink-0 text-bronze"
                                          aria-hidden
                                        />
                                      ) : (
                                        <BookOpen
                                          className="mt-0.5 size-3.5 shrink-0 text-bronze"
                                          aria-hidden
                                        />
                                      )}
                                      <span className="min-w-0">
                                        <span className="block text-[11.5px] leading-snug font-medium text-ink">
                                          {source.label}
                                        </span>
                                        <span className="block truncate text-[10px] text-muted">
                                          {sourceHost(source.url)}
                                        </span>
                                      </span>
                                    </a>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>

                        {!entry.streaming &&
                          entry.content.length > 0 &&
                          entry.id !== WELCOME_ID && (
                            <div className="mt-1 flex items-center gap-0.5 pl-1">
                              <button
                                type="button"
                                onClick={() => copy(entry)}
                                aria-label={
                                  copiedId === entry.id ? "Copied answer" : "Copy answer"
                                }
                                className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] font-medium text-muted transition-colors hover:bg-ink/5 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/50"
                              >
                                {copiedId === entry.id ? (
                                  <Check className="size-3" aria-hidden />
                                ) : (
                                  <Copy className="size-3" aria-hidden />
                                )}
                                {copiedId === entry.id ? "Copied" : "Copy"}
                              </button>
                              {canRegenerate && (
                                <button
                                  type="button"
                                  onClick={regenerate}
                                  className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] font-medium text-muted transition-colors hover:bg-ink/5 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/50"
                                >
                                  <RotateCcw className="size-3" aria-hidden />
                                  Regenerate
                                </button>
                              )}
                            </div>
                          )}
                      </div>
                    </div>
                  );
                })}

                {suggestions.length > 0 && !pending && (
                  <div className="flex flex-wrap gap-1.5 pl-9">
                    {suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => send(suggestion)}
                        className="rounded-full border border-gold/40 bg-gold/10 px-3 py-1.5 text-left text-[11.5px] font-medium text-[#8a6d33] transition-colors hover:bg-gold/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/50"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}

                <p className="sr-only" aria-live="polite">
                  {pending
                    ? status || "Denning is preparing an answer."
                    : entries.length > 1
                      ? "Denning has finished answering."
                      : ""}
                </p>
              </div>
            </div>

            {!atBottom && (
              <button
                type="button"
                onClick={() => {
                  setAtBottom(true);
                  scrollToBottom("smooth");
                }}
                aria-label="Jump to the newest message"
                className="absolute right-3 bottom-3 flex size-9 items-center justify-center rounded-full border border-line bg-white text-ink shadow-md transition-colors hover:bg-paper focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                <ArrowDown className="size-4" aria-hidden />
              </button>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              send(input);
            }}
            className="border-t border-line bg-white px-3 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
          >
            <div className="rounded-2xl border border-line bg-paper px-2.5 pt-2 pb-1.5 transition-colors focus-within:border-gold/50 focus-within:ring-2 focus-within:ring-gold/20">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    send(input);
                  }
                }}
                rows={1}
                placeholder="Ask about Ghanaian law, filing, fees…"
                aria-label="Your question"
                className="max-h-[120px] min-h-[38px] w-full resize-none bg-transparent px-1 text-[13.5px] leading-relaxed text-ink placeholder:text-muted/70 focus:outline-none"
                maxLength={2000}
              />
              <div className="flex items-center justify-between gap-2 px-1">
                <p className="text-[10px] leading-tight text-muted">
                  AI-generated — not legal advice.
                  {input.length > 1700 && (
                    <span className="ml-1 text-bronze-deep tabular-nums">
                      {input.length}/2000
                    </span>
                  )}
                </p>
                {pending ? (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    aria-label="Stop generating"
                    className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink text-white transition-colors hover:bg-ink-raise focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
                  >
                    <Square className="size-3.5 fill-current" aria-hidden />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    aria-label="Send message"
                    className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink text-white transition-all hover:bg-ink-raise focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Send className="size-4" aria-hidden />
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
