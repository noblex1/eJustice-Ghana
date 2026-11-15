import Link from "next/link";
import { ArrowLeft, FileText, Scale, Building2, Mail, FileSignature, Gavel } from "lucide-react";
import { getDocumentTemplates, getTemplateCategories, getCourtTypesForDraft } from "@/lib/queries/draft";
import { requireActiveUser } from "@/lib/auth";
import { EmptyState } from "@/components/ui/empty";

export const metadata = { title: "Document Templates - eJustice Draft" };

const CATEGORY_ICONS: Record<string, any> = {
  pleading: Scale,
  motion: Gavel,
  affidavit: FileSignature,
  contract: Building2,
  letter: Mail,
  appeal: FileText,
};

export default async function TemplatesPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    court_type?: string;
    search?: string;
  }>;
}) {
  const user = await requireActiveUser();

  const params = await searchParams;
  const { category, court_type, search } = params;

  const filters: any = {};
  if (category) filters.category = category;
  if (court_type) filters.court_type = court_type;
  if (search) filters.search = search;

  const templates = await getDocumentTemplates(filters);
  const categories = await getTemplateCategories();
  const courtTypes = await getCourtTypesForDraft();

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-12">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/portal/draft"
          className="inline-flex items-center gap-2 text-[13px] text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" />
          Back to Documents
        </Link>
        <h1 className="mt-4 font-display text-[32px] font-medium leading-tight text-ink md:text-4xl">
          Document Templates
        </h1>
        <p className="mt-2 text-[15px] text-muted">
          Professional legal document templates for Ghana courts
        </p>
      </div>

      {/* Filters */}
      <form className="mb-6 grid gap-4 rounded-xl border border-line bg-white p-6 shadow-sm md:grid-cols-[2fr_1fr_1fr_auto] md:items-end">
        <div>
          <label htmlFor="search" className="mb-2 block font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Search
          </label>
          <input
            id="search"
            name="search"
            defaultValue={search ?? ""}
            placeholder="Search templates..."
            className="h-11 w-full rounded-lg border border-line bg-white px-4 text-[15px] transition-colors placeholder:text-muted/70 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
          />
        </div>
        <div>
          <label htmlFor="category" className="mb-2 block font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Category
          </label>
          <select
            id="category"
            name="category"
            defaultValue={category ?? ""}
            className="h-11 w-full rounded-lg border border-line bg-white px-3.5 text-[15px] transition-colors focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="court_type" className="mb-2 block font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Court Level
          </label>
          <select
            id="court_type"
            name="court_type"
            defaultValue={court_type ?? ""}
            className="h-11 w-full rounded-lg border border-line bg-white px-3.5 text-[15px] transition-colors focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
          >
            <option value="">All Courts</option>
            {courtTypes.map((ct) => (
              <option key={ct} value={ct}>
                {ct}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex h-11 items-center justify-center rounded-lg bg-ink px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white shadow-sm transition-all hover:bg-ink/90"
        >
          Apply
        </button>
      </form>

      {/* Results Info */}
      <div className="mb-6 flex items-center justify-between">
        <p className="text-sm text-muted">
          {templates.length} {templates.length === 1 ? "template" : "templates"}
          {(category || court_type || search) && " matching filters"}
        </p>
        {(category || court_type || search) && (
          <Link
            href="/portal/draft/templates"
            className="text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
          >
            Clear filters
          </Link>
        )}
      </div>

      {/* Templates Grid */}
      {templates.length === 0 ? (
        <EmptyState
          title="No templates found"
          description="Try adjusting your filters."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {templates.map((template: any) => {
            const Icon = CATEGORY_ICONS[template.category] || FileText;
            const categoryInfo = categories.find((c) => c.value === template.category);

            return (
              <Link
                key={template.id}
                href={`/portal/draft/new?template=${template.id}`}
                className="group relative overflow-hidden rounded-xl border border-line bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-xl hover:shadow-gold/10"
              >
                {/* Left colored accent bar */}
                <div className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-gold via-bronze to-bronze-deep" aria-hidden />
                
                <div className="pl-7 pr-6 py-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-bronze/10 to-gold/10 ring-1 ring-bronze/20">
                      <Icon className="size-6 text-bronze" />
                    </div>
                    {template.is_official && (
                      <span className="rounded-full bg-green-50 px-3 py-1 font-label text-[10px] font-medium uppercase tracking-[0.08em] text-green-700 ring-1 ring-green-200">
                        Official
                      </span>
                    )}
                  </div>

                  <h3 className="mt-4 font-display text-lg font-semibold leading-snug text-ink group-hover:text-bronze line-clamp-2">
                    {template.name}
                  </h3>

                  {categoryInfo && (
                    <p className="mt-2 font-label text-[10px] uppercase tracking-wider text-bronze">
                      {categoryInfo.label}
                    </p>
                  )}

                  {template.description && (
                    <p className="mt-3 text-[13.5px] leading-relaxed text-muted line-clamp-2">
                      {template.description}
                    </p>
                  )}

                  {template.court_type && (
                    <div className="mt-4 flex items-center gap-2 rounded-lg bg-ink/5 px-3 py-2">
                      <Scale className="size-4 text-bronze" />
                      <span className="text-[12px] font-medium text-ink">
                        {template.court_type}
                      </span>
                    </div>
                  )}

                  {/* Divider */}
                  <div className="my-4 h-px bg-gradient-to-r from-line via-gold/20 to-line" aria-hidden />

                  <div className="flex items-center justify-between">
                    <span className="text-[12px] text-muted">
                      {(template.variables as any[])?.length || 0} fields
                    </span>
                    <span className="font-label text-[10px] font-medium uppercase tracking-wider text-bronze group-hover:text-gold">
                      Use Template →
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
