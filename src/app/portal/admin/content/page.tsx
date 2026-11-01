import { requireRole } from "@/lib/auth";
import { listApprovedResources } from "@/lib/queries";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/page-header";
import { ResourceForm } from "./content-forms";

export const metadata = { title: "Public content" };

export default async function AdminContentPage() {
  await requireRole("admin");
  const resources = listApprovedResources();

  return (
    <>
      <PageHeader
        kicker="Administration"
        title="Public content"
        intro="Approved legal resources appear on the public portal. The News page updates itself from the live feed and needs no publishing workflow. Publishing actions are audited."
      />

      <div className="grid gap-8 lg:grid-cols-2">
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
