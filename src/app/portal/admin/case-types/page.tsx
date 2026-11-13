import { requireRole } from "@/lib/auth";
import { listCaseTypes, getServiceConfig } from "@/lib/queries/services";
import { formatGhs } from "@/lib/constants";
import { PageHeader, SectionHeading } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ServiceConfigForm,
  CaseTypeForm,
  CaseTypeRow,
} from "./case-type-forms";

export const metadata = { title: "Case types & fees" };

export default async function AdminCaseTypesPage() {
  await requireRole("admin");
  const config = await getServiceConfig();
  const caseTypes = await listCaseTypes(false);

  return (
    <>
      <PageHeader
        title="Case types & fees"
        intro="Configure the case types offered through the filing-assistance service, their statutory court fees and the eJustice Ghana service charges."
      />

      <p
        className="mb-8 rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-[13.5px] font-medium leading-relaxed text-[#8a6d33]"
        role="note"
      >
        Statutory fees must reflect the official court fee schedule — verify with
        the registry before publishing.
      </p>

      {/* Service charges ------------------------------------------------ */}
      <SectionHeading title="Service charges" />
      <Card className="mb-10">
        <CardHeader>
          <CardTitle>Global service configuration</CardTitle>
        </CardHeader>
        <CardBody>
          <ServiceConfigForm config={config} />
        </CardBody>
      </Card>

      {/* Case types ----------------------------------------------------- */}
      <SectionHeading title="Case types & statutory fees" />
      <div className="mb-10 flex flex-col gap-4">
        {caseTypes.length === 0 ? (
          <Card>
            <CardBody className="text-[14px] text-muted">No case types configured yet.</CardBody>
          </Card>
        ) : (
          caseTypes.map((ct) => <CaseTypeRow key={ct.id} caseType={ct} />)
        )}
      </div>

      {/* Add new -------------------------------------------------------- */}
      <SectionHeading title="Add a case type" />
      <Card>
        <CardHeader>
          <CardTitle>New case type</CardTitle>
        </CardHeader>
        <CardBody>
          <CaseTypeForm />
        </CardBody>
      </Card>

      {/* Totals sanity strip --------------------------------------------- */}
      <p className="mt-8 text-[13px] text-muted">
        {caseTypes.length} case type{caseTypes.length === 1 ? "" : "s"} configured ·{" "}
        {caseTypes.filter((t) => t.active).length} active ·{" "}
        example total for {caseTypes[0]?.name ?? "a case type"}:{" "}
        {caseTypes[0]
          ? `${formatGhs(caseTypes[0].statutoryFee)} statutory + ${formatGhs(caseTypes[0].serviceCharge)} service`
          : "—"}
      </p>
      <Badge tone="neutral" className="mt-2">Fees in Ghana cedis (GH₵)</Badge>
    </>
  );
}
