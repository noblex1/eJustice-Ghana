import Link from "next/link";
import { Building2, MapPin, Scale } from "lucide-react";
import { requireActiveUser } from "@/lib/auth";
import { getLawyerListingById, getAssistanceRequest } from "@/lib/queries/services";
import { getApplicationById } from "@/lib/queries/services";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { NewConversationForm } from "./new-conversation-form";
import type { CaseApplication, AssistanceRequest, LawyerListing } from "@/lib/types";

export const metadata = { title: "New enquiry" };

interface ContextInfo {
  context: "application" | "assistance" | "lawyer" | "general";
  contextRef?: string;
  lawyerId?: string;
  defaultSubject: string;
  /** Server-rendered context card above the form. */
  card?: React.ReactNode;
  intro: string;
}

function applicationCard(a: CaseApplication): React.ReactNode {
  return (
    <div className="rounded-lg border border-line bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="neutral">{a.reference}</Badge>
        <Badge tone="success">{a.stage.replace(/_/g, " ")}</Badge>
      </div>
      <p className="mt-2 text-[15px] font-medium text-ink">{a.title}</p>
    </div>
  );
}

function assistanceCard(r: AssistanceRequest): React.ReactNode {
  return (
    <div className="rounded-lg border border-line bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="neutral">{r.reference}</Badge>
        <Badge tone="success">{r.stage.replace(/_/g, " ")}</Badge>
      </div>
      <p className="mt-2 text-[14.5px] text-muted">
        {r.areaOfPractice ?? "Legal assistance"}
        {r.region ? ` — ${r.region}` : ""}
      </p>
    </div>
  );
}

function lawyerCard(l: LawyerListing): React.ReactNode {
  return (
    <div className="rounded-lg border border-gold/40 bg-gold/[0.06] p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-gold/15">
          <Scale className="size-5 text-[#8a6d33]" aria-hidden />
        </span>
        <div>
          <p className="text-[15.5px] font-medium text-ink">{l.fullName}</p>
          <p className="mt-0.5 text-[13.5px] text-muted">{l.practice}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5 text-gold" aria-hidden />
              {l.town}, {l.region}
            </span>
            {l.areas.length > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="size-3.5 text-gold" aria-hidden />
                {l.areas.slice(0, 3).join(", ")}
              </span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

export default async function NewMessagePage({
  searchParams,
}: {
  searchParams: Promise<{ application?: string; assistance?: string; lawyer?: string; subject?: string }>;
}) {
  const user = await requireActiveUser();
  const sp = await searchParams;

  let info: ContextInfo = {
    context: "general",
    defaultSubject: sp.subject?.trim() || "General enquiry",
    intro:
      "Send a general enquiry to the eJustice Ghana service desk. Staff and administrators are notified and reply in this portal.",
  };

  if (sp.application) {
    const application = await getApplicationById(sp.application);
    const mine = application && (application.applicantId === user.id || user.role === "staff" || user.role === "admin");
    if (mine && application) {
      info = {
        context: "application",
        contextRef: application.id,
        defaultSubject: sp.subject?.trim() || `Application ${application.reference}`,
        card: applicationCard(application),
        intro: "Your message is attached to this case application — staff handling the file will see the full context.",
      };
    }
  } else if (sp.assistance) {
    const request = await getAssistanceRequest(user, sp.assistance);
    if (request) {
      info = {
        context: "assistance",
        contextRef: request.id,
        defaultSubject: sp.subject?.trim() || `Assistance request ${request.reference}`,
        card: assistanceCard(request),
        intro: "Your message is attached to this legal assistance request — the staff reviewing it will reply here.",
      };
    }
  } else if (sp.lawyer) {
    const listing = await getLawyerListingById(sp.lawyer);
    if (listing && listing.userId && listing.userId !== user.id) {
      info = {
        context: "lawyer",
        lawyerId: listing.id,
        defaultSubject: sp.subject?.trim() || `Enquiry for ${listing.fullName}`,
        card: lawyerCard(listing),
        intro: "Your message goes privately to this lawyer. They will reply in this portal.",
      };
    }
  }

  return (
    <>
      <PageHeader title="New enquiry" intro={info.intro} />
      <div className="flex max-w-2xl flex-col gap-6">
        {info.card}
        <div className="rounded-lg border border-line bg-white p-6 shadow-sm">
          <NewConversationForm
            context={info.context}
            contextRef={info.contextRef}
            lawyerId={info.lawyerId}
            defaultSubject={info.defaultSubject}
          />
        </div>
        <p className="text-[13px] text-muted">
          Looking for your existing conversations? Open{" "}
          <Link href="/portal/messages" className="underline decoration-gold underline-offset-4">
            Messages
          </Link>
          .
        </p>
      </div>
    </>
  );
}
