import Link from "next/link";
import Image from "next/image";
import { requireRole } from "@/lib/auth";
import { getDB } from "@/lib/demo/store";
import { setLawyerVerificationVoidAction, deleteLawyerListingVoidAction } from "@/app/actions/admin-actions";
import { fmtDate } from "@/lib/format";
import { PageHeader, SectionHeading } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";

export const metadata = { title: "Directory verification" };

export default async function AdminDirectoryPage() {
  await requireRole("admin");
  const db = getDB();
  const pending = db.lawyers
    .filter((l) => l.verification === "pending")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const verified = db.lawyers.filter((l) => l.verification === "verified" || l.verification === undefined);

  return (
    <>
      <PageHeader
        title="Directory verification"
        intro="Lawyer listings created from platform signups. A listing is published in the public Lawyers directory only after the bar enrolment is confirmed here."
      />

      <SectionHeading title={`Awaiting verification (${pending.length})`} />
      {pending.length === 0 ? (
        <EmptyState title="Nothing awaiting verification" description="New lawyer signups will appear here for enrolment checks." />
      ) : (
        <ul className="flex flex-col gap-4">
          {pending.map((l) => {
            const owner = l.userId ? db.profiles.find((p) => p.id === l.userId) : undefined;
            return (
              <li key={l.id} className="rounded-xl border border-line bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-full border border-line bg-paper-shade">
                      {l.photoUrl ? (
                        <Image src={l.photoUrl} alt={l.fullName} fill className="object-cover" unoptimized />
                      ) : (
                        <div className="flex size-full items-center justify-center font-display text-lg text-muted">
                          {l.fullName.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[16px] font-medium text-ink">{l.fullName}</p>
                      <p className="mt-0.5 text-[13.5px] text-muted">
                        {l.practice} · {l.town}, {l.region}
                        {l.calledYear ? ` · called ${l.calledYear}` : ""}
                      </p>
                      <p className="mt-1 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-ink">
                        Bar no. {l.ghanaBarNumber ?? "not provided"}
                      </p>
                      <p className="mt-1 flex flex-wrap gap-1.5">
                        <Badge tone="warning">Pending</Badge>
                        {owner ? (
                          <Badge tone="ink">Account: {owner.email}</Badge>
                        ) : (
                          <Badge tone="ink">Unlinked record</Badge>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <form action={setLawyerVerificationVoidAction}>
                      <input type="hidden" name="id" value={l.id} />
                      <input type="hidden" name="verify" value="verified" />
                      <button
                        type="submit"
                        className="inline-flex h-9 items-center rounded-md bg-ink px-4 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-white transition-colors hover:bg-ink-raise"
                      >
                        Verify & publish
                      </button>
                    </form>
                    <form action={deleteLawyerListingVoidAction}>
                      <input type="hidden" name="id" value={l.id} />
                      <button
                        type="submit"
                        className="inline-flex h-9 items-center rounded-md border border-danger/40 px-4 font-label text-[11px] font-medium uppercase tracking-[0.08em] text-danger transition-colors hover:bg-danger/5"
                      >
                        Remove listing
                      </button>
                    </form>
                  </div>
                </div>
                {owner && (
                  <Link
                    href={`/portal/admin/users?focus=${owner.id}`}
                    className="mt-3 inline-block text-[13px] font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
                  >
                    View account in users & roles
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <SectionHeading title={`Verified listings (${verified.length})`} />
      {verified.length === 0 ? (
        <EmptyState title="No verified listings" />
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-white">
          {verified.slice(0, 15).map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
              <div className="min-w-0">
                <p className="text-[14.5px] font-medium text-ink">{l.fullName}</p>
                <p className="text-[12.5px] text-muted">
                  {l.practice} · bar no. {l.ghanaBarNumber ?? "—"} · since {fmtDate(l.createdAt)}
                </p>
              </div>
              <form action={setLawyerVerificationVoidAction}>
                <input type="hidden" name="id" value={l.id} />
                <input type="hidden" name="verify" value="pending" />
                <button
                  type="submit"
                  className="inline-flex h-8 items-center rounded-md border border-line px-3 font-label text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:border-danger/40 hover:text-danger"
                >
                  Return to pending
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
