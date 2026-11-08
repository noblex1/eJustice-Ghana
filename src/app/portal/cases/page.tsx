import Link from "next/link";
import { requireActiveUser } from "@/lib/auth";
import { listCasesForUser, listPendingCounselInvites } from "@/lib/queries";
import { fmtDate } from "@/lib/format";
import { STATUS_LABELS } from "@/lib/constants";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty";
import { PageHeader } from "@/components/ui/page-header";
import { listCasesByStatus } from "@/lib/queries";
import { PendingCounselInvites } from "./pending-invites";

export const metadata = { title: "Cases" };

export default async function CasesPage() {
  const user = await requireActiveUser();
  const isPartySide = user.role === "party" || user.role === "lawyer";

  // Staff see their court's full pipeline grouped by stage; parties see their own matters.
  const statuses = isPartySide
    ? (["submitted", "correction_requested", "accepted", "rejected", "closed"] as const)
    : (["submitted", "correction_requested", "accepted", "closed", "rejected"] as const);
  const rows = await listCasesByStatus([...statuses]);
  const mine = await listCasesForUser(user);
  const visible = new Set(mine.map((c) => c.id));
  const filtered = rows.filter((r) => visible.has(r.kase.id));
  // Counsel engagement requests (Tier 2 #3) — lawyers only.
  const invites =
    user.role === "lawyer"
      ? listPendingCounselInvites(user).map(({ kase, party }) => ({
          caseId: kase.id,
          reference: kase.reference,
          title: kase.title,
          partyName: party.fullName,
        }))
      : [];

  return (
    <>
      <PageHeader
        title={isPartySide ? "My cases" : "Case files"}
        intro={
          isPartySide
            ? "Every filing you have submitted, with its current status."
            : "Cases for your court or assignment. An official role does not expose cases outside your court."
        }
        actions={
          isPartySide && (
            <Link
              href="/portal/cases/new"
              className="inline-flex h-10 items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
            >
              File a claim
            </Link>
          )
        }
      />

      {isPartySide && invites.length > 0 && (
        <PendingCounselInvites invites={invites} />
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title="No cases to show"
          description={isPartySide ? "File your first claim to see it here." : "Nothing currently in view for your court."}
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-line bg-white">
          <table className="w-full text-left">
            <caption className="sr-only">
              {filtered.length} cases showing {STATUS_LABELS.accepted ? "status" : ""} and stage
            </caption>
            <thead>
              <tr className="border-b border-line bg-paper-shade/60">
                {["Reference", "Title", "Court", "Filed", "Status"].map((h) => (
                  <th key={h} scope="col" className="px-5 py-3 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(({ kase, court }) => (
                <tr key={kase.id} className="border-b border-line last:border-b-0 hover:bg-paper/70">
                  <td className="px-5 py-3.5">
                    <Link
                      href={`/portal/cases/${kase.id}`}
                      className="font-serif text-[13.5px] font-medium text-ink underline decoration-gold underline-offset-4"
                    >
                      {kase.reference}
                    </Link>
                  </td>
                  <td className="max-w-[16rem] px-5 py-3.5 text-[14.5px] text-ink">
                    <span className="line-clamp-1 font-medium">{kase.title}</span>
                  </td>
                  <td className="px-5 py-3.5 text-[13.5px] text-muted">{court?.name ?? "—"}</td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-[13.5px] text-muted">{fmtDate(kase.createdAt)}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={kase.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
