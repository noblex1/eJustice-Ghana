import { requireRole } from "@/lib/auth";
import { listProfiles } from "@/lib/queries";
import { fmtDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { RoleChanger } from "./role-changer";

export const metadata = { title: "Users & roles" };

export default async function AdminUsersPage() {
  const user = await requireRole("admin");
  const profiles = await listProfiles();

  return (
    <>
      <PageHeader
        kicker="Administration"
        title="Users & roles"
        intro="Official roles (lawyer, judge, registrar, administrator) are granted here only — they are never self-selected. Every role change is written to the audit log."
      />
      <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
        {profiles.map((p) => (
          <li key={p.id} className="px-5 py-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[15px] font-medium text-ink">
                  {p.fullName}
                  {p.id === user.id && <span className="ml-2 text-[12px] text-muted">(you)</span>}
                </p>
                <p className="text-[13px] text-muted">{p.email}</p>
                <p className="text-[12.5px] text-muted">Joined {fmtDate(p.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={p.status === "active" ? "success" : "danger"}>{p.status}</Badge>
                <Badge tone="ink">{p.role}</Badge>
              </div>
            </div>
            {p.id !== user.id && <RoleChanger target={p} />}
          </li>
        ))}
      </ul>
    </>
  );
}
