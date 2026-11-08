import Link from "next/link";
import { Plus, FileText, Search, Filter } from "lucide-react";
import { getUserDrafts, getTemplateCategories } from "@/lib/queries/draft";
import { requireActiveUser } from "@/lib/auth";
import { EmptyState } from "@/components/ui/empty";

export const metadata = { title: "eJustice Draft - Document Drafting" };

export default async function DraftPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    type?: string;
    search?: string;
  }>;
}) {
  const user = await requireActiveUser();

  const params = await searchParams;
  const { status, type, search } = params;

  const filters: any = {};
  if (status) filters.status = status;
  if (type) filters.document_type = type;
  if (search) filters.search = search;

  const drafts = await getUserDrafts(user.id, filters);
  const categories = await getTemplateCategories();

  const statusOptions = [
    { value: "draft", label: "Draft", color: "text-muted" },
    { value: "review", label: "In Review", color: "text-blue-600" },
    { value: "finalized", label: "Finalized", color: "text-green-600" },
    { value: "filed", label: "Filed", color: "text-bronze" },
    { value: "archived", label: "Archived", color: "text-gray-400" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-12">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="font-display text-[32px] font-medium leading-tight text-ink md:text-4xl">
            eJustice Draft
          </h1>
          <p className="mt-2 text-[15px] text-muted">
            AI-powered legal document drafting and management
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/portal/draft/templates"
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-line bg-white px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm transition-all hover:border-gold/40 hover:shadow-md"
          >
            <FileText className="size-4" />
            Templates
          </Link>
          <Link
            href="/portal/draft/new"
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-bronze px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm transition-all hover:bg-bronze-deep hover:shadow-md"
          >
            <Plus className="size-4" />
            New Document
          </Link>
        </div>
      </div>

      {/* Filters */}
      <form className="mb-6 grid gap-4 rounded-xl border border-line bg-white p-6 shadow-sm md:grid-cols-[2fr_1fr_1fr_auto] md:items-end">
        <div>
          <label htmlFor="search" className="mb-2 block font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Search
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              id="search"
              name="search"
              defaultValue={search ?? ""}
              placeholder="Search by title..."
              className="h-11 w-full rounded-lg border border-line bg-white pl-10 pr-4 text-[15px] transition-colors placeholder:text-muted/70 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
            />
          </div>
        </div>
        <div>
          <label htmlFor="status" className="mb-2 block font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Status
          </label>
          <select
            id="status"
            name="status"
            defaultValue={status ?? ""}
            className="h-11 w-full rounded-lg border border-line bg-white px-3.5 text-[15px] transition-colors focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
          >
            <option value="">All Statuses</option>
            {statusOptions.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="type" className="mb-2 block font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Document Type
          </label>
          <select
            id="type"
            name="type"
            defaultValue={type ?? ""}
            className="h-11 w-full rounded-lg border border-line bg-white px-3.5 text-[15px] transition-colors focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
          >
            <option value="">All Types</option>
            {categories.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-ink px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white shadow-sm transition-all hover:bg-ink/90 hover:shadow-md"
        >
          <Filter className="size-4" />
          Filter
        </button>
      </form>

      {/* Results Info */}
      <div className="mb-6 flex items-center justify-between">
        <p className="text-sm text-muted">
          {drafts.length} {drafts.length === 1 ? "document" : "documents"}
          {(status || type || search) && " matching filters"}
        </p>
        {(status || type || search) && (
          <Link
            href="/portal/draft"
            className="text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
          >
            Clear filters
          </Link>
        )}
      </div>

      {/* Drafts List */}
      {drafts.length === 0 ? (
        <EmptyState
          title={search || status || type ? "No documents found" : "No documents yet"}
          description={
            search || status || type
              ? "Try adjusting your filters."
              : "Start creating legal documents with AI assistance."
          }
          action={
            <Link
              href="/portal/draft/new"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-bronze px-6 py-3 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm transition-all hover:bg-bronze-deep"
            >
              <Plus className="size-4" />
              Create First Document
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {drafts.map((draft: any) => {
            const statusInfo = statusOptions.find((s) => s.value === draft.status);
            const categoryInfo = categories.find((c) => c.value === draft.document_type);

            return (
              <Link
                key={draft.id}
                href={`/portal/draft/${draft.id}`}
                className="group overflow-hidden rounded-xl border border-line bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-bronze/10 ring-1 ring-bronze/20">
                    <FileText className="size-6 text-bronze" />
                  </div>
                  {statusInfo && (
                    <span
                      className={`rounded-full bg-gray-100 px-3 py-1 font-label text-[10px] font-medium uppercase tracking-[0.08em] ${statusInfo.color}`}
                    >
                      {statusInfo.label}
                    </span>
                  )}
                </div>

                <h3 className="mt-4 font-display text-lg font-medium leading-snug text-ink line-clamp-2">
                  {draft.title}
                </h3>

                {categoryInfo && (
                  <p className="mt-2 font-label text-[11px] uppercase tracking-wider text-bronze">
                    {categoryInfo.label}
                  </p>
                )}

                {draft.case && (
                  <p className="mt-2 text-[13px] text-muted">
                    Case: {draft.case.case_number}
                  </p>
                )}

                <div className="mt-4 flex items-center gap-4 border-t border-line pt-4 text-[13px] text-muted">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider">Version</span>
                    <p className="mt-0.5 font-medium text-ink">{draft.version}</p>
                  </div>
                  <div className="h-8 w-px bg-line" />
                  <div>
                    <span className="text-[11px] uppercase tracking-wider">Updated</span>
                    <p className="mt-0.5 font-medium text-ink">
                      {new Date(draft.updated_at).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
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
