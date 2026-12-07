"use client";

/**
 * Floating AI assistant widget (public pages). A gold circular button
 * opens a professional chat panel; history lives in local state and each
 * turn calls the guarded `askAssistantAction` server action.
 */
import { useEffect, useRef, useState } from "react";
import { Send, X } from "lucide-react";
import Image from "next/image";
import { askAssistantAction } from "@/app/actions/assistant-actions";
import { cn } from "@/lib/utils";

interface ChatEntry {
  role: "user" | "assistant";
  content: string;
  sources?: { label: string; url: string; kind: "legislation" | "judgment" }[];
}

const WELCOME: ChatEntry = {
  role: "assistant",
  content:
    "Hello — I am Denning, your eJustice Ghana assistant. I can give general legal information about Ghana's courts, explain our filing service, fees and hearing schedules, and prepare clearly-labelled draft documents. I am not a lawyer and cannot give legal advice.\n\nWhat would you like to know?",
};

const INITIAL_SUGGESTIONS = [
  "What does it cost to file a case?",
  "How do I file a case online?",
  "Find a lawyer",
  "Draft a statement of claim",
];

export function AiAssistant() {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<ChatEntry[]>([WELCOME]);
  const [suggestions, setSuggestions] = useState<string[]>(INITIAL_SUGGESTIONS);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  /* Escape closes the panel. */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  /* Keep the newest message in view; focus the composer when opened. */
  useEffect(() => {
    if (open) {
      bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight });
      inputRef.current?.focus();
    }
  }, [open, entries, pending]);

  async function send(question: string) {
    const text = question.trim();
    if (!text || pending) return;
    const history = entries
      .filter((e) => e !== WELCOME)
      .map((e) => ({ role: e.role, content: e.content }));
    setEntries((prev) => [...prev, { role: "user", content: text }]);
    setInput("");
    setSuggestions([]);
    setPending(true);
    try {
      const reply = await askAssistantAction({ question: text, history });
      setEntries((prev) => [
        ...prev,
        { role: "assistant", content: reply.reply, sources: reply.sources },
      ]);
      setSuggestions(reply.suggestions ?? []);
    } catch {
      setEntries((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry — I could not answer just now. Please try again in a moment." },
      ]);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {/* Floating launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ask Denning - AI legal assistant"
          className="group fixed bottom-5 right-5 z-50 flex size-16 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-gold via-gold-bright to-gold shadow-lg shadow-ink/25 transition-all duration-300 hover:scale-110 hover:shadow-xl hover:shadow-gold/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 animate-pulse-soft"
        >
          <div className="relative size-full">
            <Image
              src="/images/chatbot.jpeg"
              alt="Ask Denning"
              fill
              className="object-cover"
              sizes="64px"
            />
            {/* Animated ring */}
            <span className="absolute inset-0 -m-2 rounded-full border-2 border-white/30 animate-ping-slow" />
          </div>
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Ask Denning - AI legal assistant"
          className="fixed inset-x-3 bottom-3 z-50 flex max-h-[80vh] flex-col overflow-hidden rounded-xl border border-line bg-paper shadow-2xl shadow-ink/30 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:max-h-[70vh] sm:w-[380px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 bg-ink px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="relative flex size-9 shrink-0 overflow-hidden rounded-full bg-gold/20">
                <Image
                  src="/images/chatbot.jpeg"
                  alt="Denning AI Assistant"
                  fill
                  className="object-cover"
                  sizes="36px"
                />
              </span>
              <div>
                <p className="font-label text-[12.5px] font-medium uppercase tracking-[0.1em] text-white">
                  Ask Denning
                </p>
                <p className="text-[11.5px] leading-tight text-white/60">
                  Legal information &amp; guidance
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Denning assistant"
              className="rounded-md p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
            >
              <X className="size-4.5" aria-hidden />
            </button>
          </div>

          {/* Body */}
          <div ref={bodyRef} className="flex-1 space-y-3 overflow-y-auto bg-paper px-4 py-4">
            {entries.map((e, i) => (
              <div key={i} className={cn("flex", e.role === "user" ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[85%] whitespace-pre-wrap rounded-xl px-3.5 py-2.5 text-[13.5px] leading-relaxed",
                    e.role === "user"
                      ? "rounded-br-sm bg-gold/15 text-ink ring-1 ring-gold/30"
                      : "rounded-bl-sm border border-line bg-white text-ink shadow-sm",
                  )}
                >
                  {e.content}
                  {e.role === "assistant" && e.sources && e.sources.length > 0 && (
                    <div className="mt-2.5 border-t border-line pt-2">
                      <p className="font-label text-[9.5px] font-medium uppercase tracking-[0.14em] text-muted">
                        Sources — GhaLII
                      </p>
                      <ul className="mt-1.5 flex flex-col gap-1">
                        {e.sources.map((s) => (
                          <li key={s.url}>
                            <a
                              href={s.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="break-all text-[11.5px] font-medium text-ink underline decoration-gold underline-offset-2 transition-colors hover:text-gold"
                            >
                              {s.label}
                              <span className="sr-only"> (opens on GhaLII in a new tab)</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {pending && (
              <div className="flex justify-start">
                <div className="rounded-xl rounded-bl-sm border border-line bg-white px-3.5 py-2.5 text-[13.5px] text-muted shadow-sm">
                  Thinking…
                </div>
              </div>
            )}
            {suggestions.length > 0 && !pending && (
              <div className="flex flex-wrap gap-2 pt-1">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void send(s)}
                    className="rounded-full border border-gold/40 bg-gold/10 px-3 py-1.5 text-[12px] font-medium text-[#8a6d33] transition-colors hover:bg-gold/20"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={(ev) => {
              ev.preventDefault();
              void send(input);
            }}
            className="border-t border-line bg-white px-3 py-3"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(ev) => setInput(ev.target.value)}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter" && !ev.shiftKey) {
                    ev.preventDefault();
                    void send(input);
                  }
                }}
                rows={2}
                placeholder="Ask a question…"
                aria-label="Your question"
                className="min-h-11 flex-1 resize-none rounded-lg border border-line bg-paper px-3 py-2 text-[13.5px] leading-relaxed text-ink placeholder:text-muted/70 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
                maxLength={2000}
              />
              <button
                type="submit"
                disabled={pending || !input.trim()}
                aria-label="Send message"
                className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-ink text-white transition-colors hover:bg-ink-raise disabled:opacity-50"
              >
                <Send className="size-4" aria-hidden />
              </button>
            </div>
            <p className="mt-2 text-center text-[10.5px] leading-tight text-muted">
              AI-generated content — not legal advice.
            </p>
          </form>
        </div>
      )}
    </>
  );
}
