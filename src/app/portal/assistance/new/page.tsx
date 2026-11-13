import { requireRole } from "@/lib/auth";
import { getServiceConfig } from "@/lib/queries/services";
import { lawyerPracticeAreas } from "@/lib/queries";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { REGIONS, formatGhs } from "@/lib/constants";
import { AssistanceRequestForm } from "./assistance-request-form";

export const metadata = { title: "Request legal assistance" };

export default async function NewAssistancePage() {
  await requireRole("party", "lawyer");
  const config = await getServiceConfig();

  return (
    <>
      <PageHeader
        title="Request legal assistance"
        intro="Tell us what you need help with. eJustice Ghana reviews every request and proposes a verified lawyer suited to your matter — you decide whether to proceed."
      />

      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardBody>
            <AssistanceRequestForm
              areas={["", ...lawyerPracticeAreas]}
              regions={["", ...REGIONS]}
            />
          </CardBody>
        </Card>

        <div className="flex flex-col gap-6 self-start">
          <Card>
            <CardBody>
              <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
                How it works
              </h2>
              <ol className="mt-4 flex flex-col gap-4 text-[14.5px] leading-relaxed text-muted">
                {[
                  "Submit this form describing your situation.",
                  "Our staff review the request and may ask you for more information.",
                  "We propose a verified lawyer for your matter, with a short note.",
                  `If you proceed, the service charge of ${formatGhs(config.assistanceServiceCharge)} is payable via PayBay.`,
                ].map((step, i) => (
                  <li key={step} className="flex items-start gap-3">
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-line font-label text-[11px] font-medium text-ink">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
                Service charge
              </h2>
              <p className="mt-3 font-display text-[26px] font-medium tracking-tight text-ink">
                {formatGhs(config.assistanceServiceCharge)}
              </p>
              <p className="mt-1 text-[13.5px] leading-relaxed text-muted">
                Payable when a lawyer is proposed — not at submission.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
