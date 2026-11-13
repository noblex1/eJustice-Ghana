import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { requireActiveUser } from "@/lib/auth";
import { getConversation } from "@/lib/queries/services";
import { CONVERSATION_CONTEXT_LABELS, ROLE_LABELS } from "@/lib/constants";
import { fmtShortDateTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { closeConversationFormVoidAction } from "@/app/actions/messaging-actions";
import { ThreadComposer } from "./thread-composer";
import { MarkRead } from "./mark-read";
import type { ConversationMessage, Profile } from "@/lib/types";

export const metadata = { title: "Conversation" };

function ownMessage(user: Profile, m: ConversationMessage): boolean {
  return m.senderId === user.id;
}

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireActiveUser();
  const { id } = await params;
  const view = await getConversation(user, id);
  if (!view) notFound();
  const { conversation, messages } = view;

  const mayClose =
    (user.role === "staff" || user.role === "admin") ||
    conversation.lawyerId === user.id ||
    conversation.staffId === user.id;

  // The person on the other side of the thread, relative to the viewer.
  const counterpart =
    conversation.clientId === user.id
      ? { name: conversation.staffName ?? conversation.lawyerName ?? "eJustice Ghana team", role: conversation.lawyerName ? "lawyer" : "staff" }
      : { name: conversation.clientName, role: "party" };

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/portal/messages"
        className="inline-flex w-fit items-center gap-1.5 text-[13.5px] font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
      >
        <ArrowLeft className="size-4" aria-hidden />
        All messages
      </Link>

      {/* Header */}
      <header className="flex flex-col gap-3 rounded-lg border border-line bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{CONVERSATION_CONTEXT_LABELS[conversation.context]}</Badge>
          <Badge tone={conversation.status === "open" ? "success" : "neutral"}>
            {conversation.status === "open" ? "Open" : "Closed"}
          </Badge>
        </div>
        <h1 className="font-display text-[24px] font-medium leading-tight text-ink md:text-[28px]">
          {conversation.subject}
        </h1>
        <dl className="flex flex-wrap gap-x-8 gap-y-1 text-[13.5px] text-muted">
          <div>
            <dt className="font-label text-[10.5px] uppercase tracking-[0.12em] text-muted">Client</dt>
            <dd className="mt-0.5 text-ink">{conversation.clientName}</dd>
          </div>
          {conversation.staffId && (
            <div>
              <dt className="font-label text-[10.5px] uppercase tracking-[0.12em] text-muted">eJustice staff</dt>
              <dd className="mt-0.5 text-ink">{conversation.staffName}</dd>
            </div>
          )}
          {conversation.lawyerId && (
            <div>
              <dt className="font-label text-[10.5px] uppercase tracking-[0.12em] text-muted">Lawyer</dt>
              <dd className="mt-0.5 text-ink">{conversation.lawyerName}</dd>
            </div>
          )}
          <div>
            <dt className="font-label text-[10.5px] uppercase tracking-[0.12em] text-muted">You are</dt>
            <dd className="mt-0.5 text-ink">
              {conversation.clientId === user.id
                ? "the client"
                : conversation.lawyerId === user.id
                  ? "the lawyer"
                  : "service staff"}
            </dd>
          </div>
        </dl>
        {mayClose && conversation.status === "open" && (
          <form action={closeConversationFormVoidAction} className="border-t border-line pt-4">
            <input type="hidden" name="conversationId" value={conversation.id} />
            <button
              type="submit"
              className="inline-flex h-9 items-center rounded-md border border-ink/25 bg-white px-4 font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink"
            >
              Close conversation
            </button>
          </form>
        )}
      </header>

      {/* Thread */}
      <div className="flex flex-col gap-3">
        {messages.map((m) => {
          const own = ownMessage(user, m);
          const readByOther = own && Object.keys(m.reads).some((uid) => uid !== m.senderId);
          return (
            <div key={m.id} className={cn("flex flex-col", own ? "items-end" : "items-start")}>
              <p className="text-[12px] text-muted">
                <span className="font-medium text-ink">{m.senderName}</span>
                {" · "}
                {ROLE_LABELS[m.senderRole] ?? m.senderRole}
                {" · "}
                {fmtShortDateTime(m.createdAt)}
              </p>
              <div
                className={cn(
                  "mt-1 max-w-[85%] whitespace-pre-wrap rounded-xl px-4 py-3 text-[14.5px] leading-relaxed",
                  own
                    ? "rounded-br-sm border border-gold/30 bg-gold/10 text-ink"
                    : "rounded-bl-sm border border-line bg-white text-ink shadow-sm",
                )}
              >
                {m.body}
              </div>
              {readByOther && <p className="mt-0.5 text-[11px] text-muted">Read</p>}
            </div>
          );
        })}
      </div>

      {/* Composer / closed note */}
      {conversation.status === "open" ? (
        <ThreadComposer conversationId={conversation.id} />
      ) : (
        <div className="flex items-center gap-2.5 rounded-lg border border-line bg-paper px-5 py-4 text-[13.5px] text-muted">
          <Lock className="size-4 shrink-0 text-muted" aria-hidden />
          <p>
            This conversation is closed — {counterpart.name} can no longer reply here. Start a{" "}
            <Link href="/portal/messages/new" className="underline decoration-gold underline-offset-4">
              new enquiry
            </Link>{" "}
            if you need anything further.
          </p>
        </div>
      )}

      <MarkRead conversationId={conversation.id} />
    </div>
  );
}
