import { requireActiveUser } from "@/lib/auth";
import { listNotifications } from "@/lib/queries";
import { fmtShortDateTime } from "@/lib/format";
import { markAllReadVoidAction } from "@/app/actions/notification-actions";
import { EmptyState } from "@/components/ui/empty";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireActiveUser();
  const notifications = await listNotifications(user.id);
  const unread = notifications.filter((n) => !n.readAt).length;

  return (
    <>
      <PageHeader
        title="Notifications"
        intro="Filing receipts, review outcomes and hearing changes."
        actions={
          unread > 0 && (
            <form action={markAllReadVoidAction}>
              <button
                type="submit"
                className="inline-flex h-9 items-center rounded-md border border-ink/25 bg-white px-4 font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink"
              >
                Mark all read
              </button>
            </form>
          )
        }
      />

      {notifications.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="You will be notified here when something relevant to you happens."
        />
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
          {notifications.map((n) => (
            <li key={n.id} className={`px-5 py-4 ${!n.readAt ? "bg-gold/[0.06]" : ""}`}>
              <p className="font-label text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted">
                {fmtShortDateTime(n.createdAt)}
                {!n.readAt && <Badge tone="gold" className="ml-2">New</Badge>}
              </p>
              <p className="mt-1 text-[15px] font-medium text-ink">{n.title}</p>
              <p className="mt-0.5 text-[14px] leading-relaxed text-muted">{n.body}</p>
              {(n.actionUrl || n.link) && (
                <Link href={n.actionUrl ?? n.link!} className="mt-1.5 inline-block font-label text-[11.5px] font-medium uppercase tracking-[0.08em] text-ink underline decoration-gold underline-offset-4">
                  {n.actionLabel ?? "View"}
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
