import { requireRole } from "@/lib/auth";
import { listCourtsByLevel, listProfiles } from "@/lib/queries";
import { fmtDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { courtRoleLabel } from "@/lib/court-levels";
import { RoleChanger } from "./role-changer";

export const metadata = { title: "Users & roles" };

export default async function AdminUsersPage() {
  const user = await requireRole("admin");
  const profiles = await listProfiles();
  const courts = listCourtsByLevel();
  const courtById = new Map(courts.map((c) => [c.id, c]));

  return (
    <>
      <PageHeader
        title="Users & roles"
        intro="Official roles (lawyer, registrar, judge, eJustice staff, administrator) are granted here only — they are never self-selected. Attach officials to their court; the court's level supplies the title (Justice, Judge, Magistrate). Every change is audited."
      />
      <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
        {profiles.map((p) => {
          const court = p.courtId ? courtById.get(p.courtId) : undefined;
          const extraCourts = (p.courtIds ?? []).filter((id) => id !== p.courtId);
          return (
            <li key={p.id} className="px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[15px] font-medium text-ink">
                    {p.fullName}
                    {p.id === user.id && <span className="ml-2 text-[12px] text-muted">(you)</span>}
                  </p>
                  <p className="text-[13px] text-muted">{p.email}</p>
                  <p className="text-[12.5px] text-muted">
                    Joined {fmtDate(p.createdAt)}
                    {court ? ` · ${court.name}` : ""}
                    {extraCourts.length > 0
                      ? ` · +${extraCourts.length} additional court${extraCourts.length === 1 ? "" : "s"}`
                      : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={p.status === "active" ? "success" : "danger"}>{p.status}</Badge>
                  <Badge tone="ink">
                    {p.role === "judge" || p.role === "registrar"
                      ? courtRoleLabel(p.role, court?.type)
                      : p.role}
                  </Badge>
                </div>
              </div>
              {p.id !== user.id && (
                <RoleChanger
                  target={{ ...p, courtIds: [p.courtId, ...(p.courtIds ?? [])].filter((id): id is string => Boolean(id)) }}
                  courts={courts.map((c) => ({ id: c.id, name: c.name, type: c.type }))}
                />
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
