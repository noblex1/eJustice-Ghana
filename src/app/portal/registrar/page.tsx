import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getCourt, listRegistrarQueue, listCasesForUser } from "@/lib/queries";
import { fmtDate, fmtAmount } from "@/lib/format";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Filing queue" };

export default async function RegistrarQueuePage() {
  const user = await requireRole("registrar", "admin");
  const queue = await listRegistrarQueue(user);
  const court = user.courtId ? getCourt(user.courtId) : undefined;

  const backlog = queue.filter((c) => c.status === "submitted");
  const corrections = queue.filter((c) => c.status === "correction_requested");
  // Service of process (Tier 3 #7): accepted matters in the registrar's
  // scope with parties the registry has not yet served with the case
  // papers. Sourced from the court's full case list, not the review
  // queue, so it survives on days with nothing to review.
  const courtScope = listCasesForUser(user);
  const awaitingService = courtScope.filter(
    (c) => c.status === "accepted" && c.parties.some((p) => !p.servedAt),
  );

  return (
    <>
      <PageHeader
        title={court ? `${court.name} — filing queue` : "Filing queue"}
        intro="Filings awaiting review, grouped by stage. Accept, reject with reasons, or request corrections from the party."
        actions={
          court ? (
            <Link
              href="/portal/court"
              className="inline-flex h-10 items-center rounded-md border border-line bg-white px-4 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-ink hover:border-ink/40"
            >
              Court overview
            </Link>
          ) : undefined
        }
      />

      {court && (
        <div className="-mt-2 mb-6 flex flex-wrap items-center gap-2">
          <Badge tone="ink">{court.type}</Badge>
          <Badge tone="neutral">{court.district}, {court.region} Region</Badge>
        </div>
      )}

      {queue.length === 0 && (
        <EmptyState
          title="The queue is clear"
          description="New filings will appear here for review as parties submit them."
        />
      )}

      {backlog.length > 0 && (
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
        </>
      )}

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

      {awaitingService.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 font-label text-[11.5px] font-medium uppercase tracking-[0.12em] text-muted">
            Service of process outstanding ({awaitingService.length})
          </h2>
          <ul className="flex flex-col gap-3">
            {awaitingService.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/portal/cases/${c.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white px-5 py-4 hover:border-ink/25"
                >
                  <div className="min-w-0">
                    <p className="font-serif text-[13.5px] font-medium text-gold">{c.reference}</p>
                    <p className="mt-0.5 truncate text-[15px] font-medium text-ink">{c.title}</p>
                    <p className="mt-0.5 text-[13px] text-muted">
                      {c.parties.filter((p) => !p.servedAt).length} of {c.parties.length}{" "}
                      {c.parties.filter((p) => !p.servedAt).length === 1 ? "party" : "parties"} unserved
                    </p>
                  </div>
                  <Badge tone="warning">Service outstanding</Badge>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
