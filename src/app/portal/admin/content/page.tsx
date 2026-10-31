import { requireRole } from "@/lib/auth";
import { listPublishedAnnouncements, listApprovedResources } from "@/lib/queries";
import { fmtDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SectionHeading } from "@/components/ui/page-header";
import { AnnouncementForm, ResourceForm } from "./content-forms";

export const metadata = { title: "Public content" };

export default async function AdminContentPage() {
  await requireRole("admin");
  const [announcements, resources] = await Promise.all([
    listPublishedAnnouncements(),
    listApprovedResources(),
  ]);

  return (
    <>
      <PageHeader
        kicker="Administration"
        title="Public content"
        intro="Approved announcements and legal resources appear on the public portal. Publishing actions are audited."
      />

      <div className="grid gap-8 lg:grid-cols-2">
        <Card>
          <CardBody>
            <SectionHeading title="Published announcements" className="mb-4" />
            <ul className="flex flex-col gap-3 text-sm">
              {announcements.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 border-b border-line pb-3 last:border-b-0">
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-ink">{a.title}</span>
                    <span className="text-[12.5px] text-muted">{fmtDate(a.publishedAt ?? a.createdAt)}</span>
                  </span>
                  <Badge tone={a.status === "published" ? "success" : "warning"}>{a.status}</Badge>
                </li>
              ))}
              {announcements.length === 0 && <li className="text-muted">Nothing published.</li>}
            </ul>
            <div className="mt-5 border-t border-line pt-5">
              <h3 className="font-label text-[11.5px] font-semibold uppercase tracking-[0.12em] text-ink">
                New announcement
              </h3>
              <div className="mt-4">
                <AnnouncementForm />
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <SectionHeading title="Approved legal resources" className="mb-4" />
            <ul className="flex flex-col gap-3 text-sm">
              {resources.map((r) => (
                <li key={r.id} className="border-b border-line pb-3 last:border-b-0">
                  <p className="truncate font-medium text-ink">{r.title}</p>
                  <p className="truncate text-[12.5px] text-muted">{r.url}</p>
                </li>
              ))}
              {resources.length === 0 && <li className="text-muted">None approved yet.</li>}
            </ul>
            <div className="mt-5 border-t border-line pt-5">
              <h3 className="font-label text-[11.5px] font-semibold uppercase tracking-[0.12em] text-ink">
                Approve a resource
              </h3>
              <div className="mt-4">
                <ResourceForm />
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
