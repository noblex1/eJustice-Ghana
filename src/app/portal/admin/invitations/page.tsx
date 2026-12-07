import { requireRole } from "@/lib/auth";
import { listInvitations, listCourtsByLevel } from "@/lib/queries";
import { fmtDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Badge, BadgeTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { courtRoleLabel } from "@/lib/court-levels";
import { InvitationForm, RevokeButton } from "./invitation-forms";

export const metadata = { title: "Invitations" };

const INVITATION_TONES: Record<string, BadgeTone> = {
  pending: "warning",
  accepted: "success",
  revoked: "danger",
};

export default async function AdminInvitationsPage() {
  await requireRole("admin");
  const invitations = await listInvitations();
  const courts = listCourtsByLevel();
  const courtById = new Map(courts.map((c) => [c.id, c]));
  const courtName = (id?: string) => courtById.get(id ?? "")?.name ?? "";

  return (
    <>
      <PageHeader
        title="Invitations"
        intro="Official accounts are created by invitation. A pending invitation allows the named person to join with the shown role and court — nothing more."
      />

      <div className="rounded-lg border border-line bg-white p-5">
        <h2 className="font-label text-[12px] font-medium uppercase tracking-[0.12em] text-ink">
          New invitation
        </h2>
        <div className="mt-3">
          <InvitationForm
            courts={courts.map((c) => ({ id: c.id, name: c.name, type: c.type }))}
          />
        </div>
      </div>

      <h2 className="mb-3 mt-8 font-label text-[11.5px] font-medium uppercase tracking-[0.12em] text-muted">
        Invitation history
      </h2>
      {invitations.length === 0 ? (
        <EmptyState title="No invitations yet" />
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
          {invitations.map((inv) => (
            <li key={inv.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div>
                <p className="text-[14.5px] font-medium text-ink">{inv.email}</p>
                <p className="text-[13px] text-muted">
                  {courtName(inv.courtId)
                    ? `${courtRoleLabel(inv.role, courtById.get(inv.courtId ?? "")?.type)} · ${courtName(inv.courtId)}`
                    : inv.role.charAt(0).toUpperCase() + inv.role.slice(1)}{" "}
                  · invited {fmtDate(inv.invitedAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={INVITATION_TONES[inv.status]}>{inv.status}</Badge>
                {inv.status === "pending" && <RevokeButton id={inv.id} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
