import Link from "next/link";
import { requireActiveUser } from "@/lib/auth";
import { listConversationsForUser } from "@/lib/queries/services";
import { CONVERSATION_CONTEXT_LABELS } from "@/lib/constants";
import { fmtShortDateTime } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { MessageSquare } from "lucide-react";
import type { Conversation, Profile } from "@/lib/types";

export const metadata = { title: "Messages" };

/** The name shown on the other side of the conversation, relative to the
 *  viewer: staff see the client; clients see their staff contact, lawyer
 *  or the service desk. */
function counterpart(user: Profile, conversation: Conversation): string {
  if (user.role === "staff" || user.role === "admin") return conversation.clientName;
  return conversation.staffName ?? conversation.lawyerName ?? "eJustice Ghana team";
}

export default async function MessagesPage() {
  const user = await requireActiveUser();
  const rows = await listConversationsForUser(user);

  return (
    <>
      <PageHeader
        title="Messages"
        intro="Direct conversations with the eJustice Ghana service desk or the lawyer you are enquiring with."
        actions={
          <Link
            href="/portal/messages/new"
            className="inline-flex h-10 items-center gap-2 rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
          >
            <MessageSquare className="size-4" aria-hidden />
            New enquiry
          </Link>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          title="No conversations yet"
          description="Start a new enquiry to reach the service desk, or message a lawyer from their featured listing."
        />
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
          {rows.map(({ conversation, lastMessage, unread }) => (
            <li key={conversation.id}>
              <Link
                href={`/portal/messages/${conversation.id}`}
                className="block px-5 py-4 transition-colors hover:bg-paper"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="neutral">{CONVERSATION_CONTEXT_LABELS[conversation.context]}</Badge>
                  {unread > 0 ? (
                    <Badge tone="gold">{unread} new</Badge>
                  ) : null}
                  <Badge tone={conversation.status === "open" ? "success" : "neutral"}>
                    {conversation.status === "open" ? "Open" : "Closed"}
                  </Badge>
                  <span className="ml-auto text-[12.5px] text-muted">
                    {fmtShortDateTime(conversation.lastMessageAt)}
                  </span>
                </div>
                <p className="mt-1.5 text-[15.5px] font-medium text-ink">{conversation.subject}</p>
                <p className="mt-0.5 text-[13.5px] text-muted">
                  {counterpart(user, conversation)}
                  {lastMessage && ` — ${lastMessage.body.slice(0, 110)}${lastMessage.body.length > 110 ? "…" : ""}`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
