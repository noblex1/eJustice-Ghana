import { requireRole } from "@/lib/auth";
import { listAllScheduledHearings } from "@/lib/queries/services";
import { SCHEDULED_HEARING_STATUS_LABELS } from "@/lib/constants";
import { Card, CardBody, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty";
import { listCourts } from "@/lib/queries";
import { HearingForm } from "./hearing-form";
import { BulkUploadForm } from "./bulk-upload-form";
import { HearingRow } from "./hearing-row";

export const metadata = { title: "Hearing schedule" };

export default async function StaffHearingsPage() {
  await requireRole("staff", "admin");
  const hearings = await listAllScheduledHearings();
  const courts = listCourts().map((c) => ({ id: c.id, name: `${c.name} (${c.type})` }));

  return (
    <>
      <PageHeader
        title="Hearing schedule"
        intro="Obtain hearing lists from court registries, keep them up to date and publish them. Published entries appear on the public hearings page with their source and last-updated date."
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardBody>
            <CardTitle>Add a hearing</CardTitle>
            <p className="mt-2 text-[13.5px] text-muted">
              Single entries added here are attributed to you as the source of record.
            </p>
            <HearingForm courts={courts} />
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <CardTitle>Bulk upload</CardTitle>
            <p className="mt-2 text-[13.5px] text-muted">
              Paste a registry list — one hearing per line. Malformed lines are skipped and reported; every imported entry is published.
            </p>
            <BulkUploadForm />
          </CardBody>
        </Card>
      </div>

      <Card className="mt-8">
        <CardBody>
          <CardTitle>Manage schedule ({hearings.length})</CardTitle>
          {hearings.length === 0 ? (
            <EmptyState
              title="The schedule is empty"
              description="Add a single hearing above or import a registry list to populate the public hearings page."
              className="mt-4"
            />
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {hearings.map((hearing) => (
                <HearingRow key={hearing.id} hearing={hearing} />
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <p className="mt-6 text-[13px] text-muted">
        Statuses: {Object.values(SCHEDULED_HEARING_STATUS_LABELS).join(" · ")}. Unpublished or
        non-scheduled entries never appear on the public hearings page.
      </p>
    </>
  );
}
