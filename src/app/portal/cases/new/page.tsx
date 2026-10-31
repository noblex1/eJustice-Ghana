import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { listCourts } from "@/lib/queries";
import { PageHeader } from "@/components/ui/page-header";
import { FilingWizard } from "./filing-wizard";

export const metadata = { title: "File a claim" };

export default async function NewCasePage() {
  const user = await requireUser();
  // Filing is for parties and representing lawyers — officials file offline.
  if (user.role !== "party" && user.role !== "lawyer") {
    redirect("/portal?denied=1");
  }
  const courts = await listCourts();

  return (
    <>
      <PageHeader
        kicker="Guided filing"
        title="File a civil claim"
        intro="The MVP supports one case type under stakeholder review: civil claims for debt recovery. Each step is checked before submission and a registrar reviews every filing."
      />
      <FilingWizard
        courts={courts.map((c) => ({ id: c.id, name: c.name, type: c.type, region: c.region }))}
        userDefault={{
          fullName: user.fullName,
          email: user.email,
          phone: user.phone ?? "",
        }}
      />
    </>
  );
}
