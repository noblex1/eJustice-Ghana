import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { listRegistrarQueue } from "@/lib/queries";
import { fmtDate, fmtAmount } from "@/lib/format";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Filing queue" };

export default async function RegistrarQueuePage() {
  const user = await requireRole("registrar", "admin");
  const queue = await listRegistrarQueue(user);

  const backlog = queue.filter((c) => c.status === "submitted");
  const corrections = queue.filter((c) => c.status === "correction_requested");

  return (
    <>
      <PageHeader
        kicker={user.role === "registrar" ? "Registry" : "Administration"}
        title="Filing queue"
        intro="Filings awaiting review, grouped by stage. Accept, reject with reasons, or request corrections from the party."
      />

      {queue.length === 0 ? (
        <EmptyState
          title="The queue is clear"
          description="New filings will appear here for review as parties submit them."
        />
      ) : (
        <>
          <h2 className="mb-3 font-label text-[11.5px] font-medium uppercase tracking-[0.12em] text-muted">
            Awaiting first review ({backlog.length})
          </h2>
          <ul className="mb-10 flex flex-col gap-3">
            {backlog.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/portal/cases/${c.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white px-5 py-4 hover:border-ink/25"
                >
                  <div className="min-w-0">
                    <p className="font-serif text-[13.5px] font-medium text-gold">{c.reference}</p>
                    <p className="mt-0.5 truncate text-[15px] font-medium text-ink">{c.title}</p>
                    <p className="mt-0.5 text-[13px] text-muted">
                      Filed {fmtDate(c.createdAt)} · claims {fmtAmount(c.amountClaimed)}
                    </p>
                  </div>
                  <StatusBadge status={c.status} />
                </Link>
              </li>
            ))}
          </ul>

          {corrections.length > 0 && (
            <>
              <h2 className="mb-3 font-label text-[11.5px] font-medium uppercase tracking-[0.12em] text-muted">
                Corrections outstanding ({corrections.length})
              </h2>
              <ul className="flex flex-col gap-3">
                {corrections.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/portal/cases/${c.id}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/30 bg-warning/5 px-5 py-4 hover:border-warning/60"
                    >
                      <div className="min-w-0">
                        <p className="font-serif text-[13.5px] font-medium text-gold">{c.reference}</p>
                        <p className="mt-0.5 truncate text-[15px] font-medium text-ink">{c.title}</p>
                      </div>
                      <StatusBadge status={c.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </>
  );
}
