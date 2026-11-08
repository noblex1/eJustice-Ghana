import { requireRole } from "@/lib/auth";
import { listAllJudgments } from "@/lib/queries";
import { listCourts } from "@/lib/queries/directories";
import { PageHeader, SectionHeading } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { setJudgmentStateVoidAction, deleteJudgmentVoidAction } from "@/app/actions/judgment-actions";
import { PublishJudgmentForm } from "./publish-form";

export const metadata = { title: "Judgments registry" };

/**
 * Editorial registry for the public judgments library (Tier 3 #6).
 * Administrators publish decisions, and can unpublish or remove them.
 * Every action is written to the audit trail.
 */
export default async function AdminJudgmentsPage() {
  await requireRole("admin");
  const judgments = listAllJudgments();
  const courtOptions = (await listCourts()).map((c) => ({ id: c.id, name: c.name }));

  return (
    <>
      <PageHeader
        title="Judgments registry"
        intro="Published decisions appear in the public Judgments Library with full-text search. Publishing, unpublishing and removal are all audited."
      />

      <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardBody>
            <SectionHeading title="Publish a judgment" className="mb-4" />
            <PublishJudgmentForm courts={courtOptions} />
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <SectionHeading title="Registry contents" className="mb-4" />
            {judgments.length === 0 ? (
              <p className="text-sm text-muted">No judgments recorded yet.</p>
            ) : (
              <ul className="flex flex-col gap-4 text-sm">
                {judgments.map((j) => (
                  <li key={j.id} className="border-b border-line pb-4 last:border-b-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">{j.title}</p>
                        <p className="mt-0.5 text-[12.5px] text-muted">
                          {j.decidedOn}
                          {j.caseRef ? ` · ${j.caseRef}` : ""}
                        </p>
                      </div>
                      <Badge tone={j.approved ? "success" : "neutral"}>
                        {j.approved ? "Public" : "Draft"}
                      </Badge>
                    </div>
                    <div className="mt-2 flex gap-2">
                      {j.approved ? (
                        <form action={setJudgmentStateVoidAction}>
                          <input type="hidden" name="id" value={j.id} />
                          <input type="hidden" name="approved" value="false" />
                          <button
                            type="submit"
                            className="rounded-md border border-line px-3 py-1.5 text-[12.5px] text-ink hover:bg-paper"
                          >
                            Unpublish
                          </button>
                        </form>
                      ) : (
                        <form action={setJudgmentStateVoidAction}>
                          <input type="hidden" name="id" value={j.id} />
                          <input type="hidden" name="approved" value="true" />
                          <button
                            type="submit"
                            className="rounded-md border border-line px-3 py-1.5 text-[12.5px] text-ink hover:bg-paper"
                          >
                            Publish
                          </button>
                        </form>
                      )}
                      <form action={deleteJudgmentVoidAction}>
                        <input type="hidden" name="id" value={j.id} />
                        <button
                          type="submit"
                          className="rounded-md border border-line px-3 py-1.5 text-[12.5px] text-danger hover:bg-danger/5"
                        >
                          Remove
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
