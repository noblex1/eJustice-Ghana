import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listDraftsForUser } from "@/lib/queries";
import { DRAFT_TEMPLATES, getDraftTemplate } from "@/lib/drafting-templates";
import { fmtDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { DraftEditor } from "./draft-editor";

export const metadata = { title: "Drafting workspace" };

export default async function DraftsPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; template?: string }>;
}) {
  const user = await requireUser();
  const { id, template } = await searchParams;
  const drafts = listDraftsForUser(user.id);

  // Editing an existing owned draft.
  if (id) {
    const draft = drafts.find((d) => d.id === id);
    if (!draft) {
      return (
        <>
          <PageHeader
            kicker="Drafting workspace"
            title="Draft not found"
            intro="This draft does not exist or belongs to another user."
          />
          <Link href="/portal/drafts" className="text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold">
            Back to your drafts
          </Link>
        </>
      );
    }
    return (
      <>
        <PageHeader
          kicker="Drafting workspace"
          title="Edit draft"
          intro="A private working document — only you can see and change it."
        />
        <DraftEditor initial={draft} />
      </>
    );
  }

  // Starting a fresh draft from a chosen template.
  if (template && getDraftTemplate(template)) {
    return (
      <>
        <PageHeader
          kicker="Drafting workspace"
          title="New draft"
          intro="Fill the template fields; the preview updates as you type. Save when you want to keep your work."
        />
        <DraftEditor initial={null} />
      </>
    );
  }

  // Draft list + template picker.
  return (
    <>
      <PageHeader
        kicker="Drafting workspace"
        title="Drafts"
        intro="Prepare letters, claim statements and sworn statements from guided templates — then copy or download the text. Drafts are private working documents and are not filed to any case."
      />

      <SectionHeading title="Your drafts" className="mb-4" />
      {drafts.length === 0 ? (
        <EmptyState
          title="No drafts yet"
          description="Pick a template below to start your first draft."
        />
      ) : (
        <Card className="mb-10">
          <CardBody>
            <ul className="flex flex-col divide-y divide-line">
              {drafts.map((d) => (
                <li key={d.id} className="py-4 first:pt-0 last:pb-0">
                  <Link
                    href={`/portal/drafts?id=${d.id}`}
                    className="flex flex-wrap items-center justify-between gap-3"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-ink hover:text-ink-raise">
                        {d.title}
                      </span>
                      <span className="text-[12.5px] text-muted">
                        {getDraftTemplate(d.templateId)?.title ?? "Unknown template"} ·
                        updated {fmtDate(d.updatedAt)}
                      </span>
                    </span>
                    <span className="font-label text-[11px] font-semibold uppercase tracking-[0.1em] text-gold-bright">
                      Open →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      )}

      <SectionHeading title="Start a new draft" className="mb-4" />
      <div className="flex flex-wrap items-start justify-between">
        <ul className="grid w-full gap-4 md:grid-cols-3">
          {DRAFT_TEMPLATES.map((t) => (
            <li key={t.id}>
              <Link
                href={`/portal/drafts?template=${t.id}`}
                className="flex h-full flex-col rounded-xl border border-line bg-white p-6 shadow-sm transition hover:border-gold/40 hover:shadow-md"
              >
                <Badge tone="warning" className="w-fit">Demo template</Badge>
                <h3 className="mt-3 font-display text-[17px] font-medium leading-snug text-ink">
                  {t.title}
                </h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
                  {t.description}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-6 text-[13px] leading-relaxed text-muted">
        These templates are internal drafting aids prepared for the prototype.
        They are not approved court forms; confirm current requirements with the
        relevant registry before relying on any draft.
      </p>
    </>
  );
}
