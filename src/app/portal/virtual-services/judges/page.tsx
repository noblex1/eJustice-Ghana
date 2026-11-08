import Link from "next/link";
import { ArrowLeft, Scale, Award, FileText } from "lucide-react";
import { requireActiveUser } from "@/lib/auth";
import { getVirtualJudges, getCourtLevels, getSpecializations } from "@/lib/queries/virtual-services";
import { EmptyState } from "@/components/ui/empty";

export const metadata = { title: "Virtual Judges - eJustice Ghana" };

export default async function VirtualJudgesPage({
  searchParams,
}: {
  searchParams: Promise<{
    court_level?: string;
    specialization?: string;
  }>;
}) {
  const user = await requireActiveUser();
  const params = await searchParams;
  const { court_level, specialization } = params;

  const filters: any = {};
  if (court_level) filters.court_level = court_level;
  if (specialization) filters.specialization = specialization;

  const judges = await getVirtualJudges(filters);
  const courtLevels = getCourtLevels();
  const specializations = getSpecializations();

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-12">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/portal/virtual-services"
          className="inline-flex items-center gap-2 text-[13px] text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" />
          Back to Services
        </Link>
        <h1 className="mt-4 font-display text-[32px] font-medium leading-tight text-ink md:text-4xl">
          Virtual Judges
        </h1>
        <p className="mt-2 text-[15px] text-muted">
          Consult with AI judges for legal opinions, case guidance, and judicial perspectives
        </p>
      </div>

      {/* Filters */}
      <form className="mb-6 grid gap-4 rounded-xl border border-line bg-white p-6 shadow-sm md:grid-cols-[1fr_1fr_auto] md:items-end">
        <div>
          <label htmlFor="court_level" className="mb-2 block font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Court Level
          </label>
          <select
            id="court_level"
            name="court_level"
            defaultValue={court_level ?? ""}
            className="h-11 w-full rounded-lg border border-line bg-white px-3.5 text-[15px] transition-colors focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
          >
            <option value="">All Courts</option>
            {courtLevels.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="specialization" className="mb-2 block font-label text-[11.5px] font-medium uppercase tracking-[0.1em] text-ink">
            Specialization
          </label>
          <select
            id="specialization"
            name="specialization"
            defaultValue={specialization ?? ""}
            className="h-11 w-full rounded-lg border border-line bg-white px-3.5 text-[15px] transition-colors focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/20"
          >
            <option value="">All Specializations</option>
            {specializations.map((spec) => (
              <option key={spec} value={spec}>
                {spec}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex h-11 items-center justify-center rounded-lg bg-ink px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white shadow-sm transition-all hover:bg-ink/90"
        >
          Filter
        </button>
      </form>

      {/* Results */}
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-muted">
          {judges.length} {judges.length === 1 ? "judge" : "judges"} available
        </p>
        {(court_level || specialization) && (
          <Link
            href="/portal/virtual-services/judges"
            className="text-sm font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
          >
            Clear filters
          </Link>
        )}
      </div>

      {/* Judges Grid */}
      {judges.length === 0 ? (
        <EmptyState
          title="No judges found"
          description="Try adjusting your filters."
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {judges.map((judge: any) => (
            <div
              key={judge.id}
              className="group overflow-hidden rounded-xl border border-line bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-lg"
            >
              <div className="p-6">
                <div className="flex items-start gap-4">
                  <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-bronze/10 to-gold/10 ring-1 ring-bronze/20">
                    <Scale className="size-8 text-bronze" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-display text-lg font-medium leading-snug text-ink">
                      {judge.title} {judge.name}
                    </h3>
                    <p className="mt-1 font-label text-[11px] uppercase tracking-wider text-bronze">
                      {judge.court_level}
                    </p>
                  </div>
                </div>

                {judge.bio && (
                  <p className="mt-4 text-[14px] leading-relaxed text-muted line-clamp-3">
                    {judge.bio}
                  </p>
                )}

                {judge.specializations && judge.specializations.length > 0 && (
                  <div className="mt-4">
                    <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted">
                      Specializations
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {judge.specializations.slice(0, 3).map((spec: string) => (
                        <span
                          key={spec}
                          className="inline-flex items-center whitespace-nowrap rounded-full bg-bronze/10 px-3 py-1 font-label text-[10px] font-medium uppercase tracking-[0.08em] text-bronze ring-1 ring-bronze/20"
                        >
                          {spec}
                        </span>
                      ))}
                      {judge.specializations.length > 3 && (
                        <span className="inline-flex items-center whitespace-nowrap rounded-full bg-muted/10 px-3 py-1 font-label text-[10px] font-medium uppercase tracking-[0.08em] text-muted">
                          +{judge.specializations.length - 3}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div className="mt-5 flex items-center gap-4 border-t border-line pt-4">
                  <div className="flex items-center gap-2">
                    <Award className="size-4 text-gold" />
                    <span className="text-[13px] text-muted">
                      {judge.cases_handled} cases
                    </span>
                  </div>
                  <div className="h-4 w-px bg-line" />
                  <div className={`flex items-center gap-1.5 ${
                    judge.availability_status === "available"
                      ? "text-green-600"
                      : judge.availability_status === "busy"
                      ? "text-yellow-600"
                      : "text-gray-400"
                  }`}>
                    <span className="size-2 animate-pulse rounded-full bg-current" />
                    <span className="text-[12px] capitalize">
                      {judge.availability_status}
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-line bg-gradient-to-r from-paper to-white p-4">
                <Link
                  href={`/portal/virtual-services/consultations/new?type=judge&id=${judge.id}`}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-bronze px-4 py-2.5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink shadow-sm transition-all hover:bg-bronze-deep hover:shadow-md"
                >
                  <FileText className="size-4" />
                  Request Consultation
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
