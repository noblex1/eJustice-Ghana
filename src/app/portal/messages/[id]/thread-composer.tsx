"use client";

/** Message composer for a conversation thread. */
import { useActionState } from "react";
import { Send } from "lucide-react";
import { sendConversationMessageStateAction } from "@/app/actions/messaging-actions";
import { Textarea } from "@/components/ui/form";

export function ThreadComposer({ conversationId }: { conversationId: string }) {
  const [state, action, pending] = useActionState(sendConversationMessageStateAction, {});

  return (
    <form action={action} className="border-t border-line bg-white p-5">
      <input type="hidden" name="conversationId" value={conversationId} />
      {state.error && (
        <p className="mb-3 text-[13.5px] font-medium text-danger" role="alert">
          {state.error}
        </p>
      )}
      <div className="flex items-end gap-3">
        <Textarea
          name="body"
          required
          maxLength={4000}
          placeholder="Type your message…"
          aria-label="Your message"
          className="min-h-20 flex-1"
        />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
        >
          <Send className="size-4" aria-hidden />
          {pending ? "Sending…" : "Send"}
        </button>
      </div>
      <p className="mt-2 text-[12px] text-muted">Up to 4000 characters per message.</p>
    </form>
  );
}
