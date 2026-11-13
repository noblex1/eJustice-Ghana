import { redirect } from "next/navigation";
import { requireActiveUser } from "@/lib/auth";
import { listCaseTypes } from "@/lib/queries/services";
import { PageHeader } from "@/components/ui/page-header";
import { ApplicationWizard } from "./application-wizard";

export const metadata = { title: "Start a case application" };

/** Application wizard entry (§2). For registered clients and lawyers. */
export default async function ApplyPage({
  searchParams,
}: {
  searchParams: Promise<{ caseType?: string }>;
}) {
  const user = await requireActiveUser();
  if (user.role !== "party" && user.role !== "lawyer") {
    redirect("/portal?denied=1");
  }
  const { caseType } = await searchParams;
  const caseTypes = await listCaseTypes(true);

  return (
    <>
      <PageHeader
        title="Start a case application"
        intro="Complete the steps below and our case processing team will review, prepare and file the matter at the court on your behalf. You can track every stage in your portal."
      />
      <ApplicationWizard
        caseTypes={caseTypes}
        preselectedId={caseType && caseTypes.some((t) => t.id === caseType) ? caseType : undefined}
        userDefault={{ fullName: user.fullName, email: user.email, phone: user.phone ?? "" }}
      />
    </>
  );
}
