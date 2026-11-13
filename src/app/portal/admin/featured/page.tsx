import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { listLawyers } from "@/lib/queries";
import { getServiceConfig } from "@/lib/queries/services";
import { fmtDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty";
import { PageHeader } from "@/components/ui/page-header";
import { FeaturedManageActions } from "./featured-manage-actions";

export const metadata = { title: "Featured listings" };

export default async function AdminFeaturedPage() {
  await requireRole("admin");
  const listings = listLawyers(); // all listings, sorted by region/name
  const config = await getServiceConfig();
  const now = new Date().toISOString();

  return (
    <>
      <PageHeader
        title="Featured listings"
        intro="Manage which lawyers are promoted in the public directory. Paid features activate automatically after a PayBay payment; this page also allows manual activation (comps) without payment."
      />

      {listings.length === 0 ? (
        <EmptyState
          title="No lawyer listings"
          description="Listings appear once lawyers register on the platform."
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full min-w-[70rem] text-left">
            <caption className="sr-only">Lawyer featured listings management</caption>
            <thead>
              <tr className="border-b border-line bg-paper-shade/60">
                {["Lawyer", "Practice", "Verification", "Featured", "Payment", "Manage"].map((h) => (
                  <th key={h} scope="col" className="px-5 py-3 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {listings.map((l) => {
                const active = !!l.featuredUntil && l.featuredUntil > now;
                return (
                  <tr key={l.id} className="border-b border-line last:border-b-0 hover:bg-paper/70">
                    <td className="px-5 py-3.5 text-[13.5px]">
                      <span className="font-medium text-ink">{l.fullName}</span>
                      <span className="block text-[12.5px] text-muted">{l.town}, {l.region}</span>
                    </td>
                    <td className="px-5 py-3.5 text-[13.5px] text-muted">{l.practice || "—"}</td>
                    <td className="px-5 py-3.5">
                      <Badge tone={l.verification === "verified" ? "success" : "warning"}>
                        {l.verification === "verified" ? "Verified" : "Pending"}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-[13.5px]">
                      {l.featuredUntil ? (
                        active ? (
                          <Badge tone="gold">Active until {fmtDate(l.featuredUntil)}</Badge>
                        ) : (
                          <Badge tone="neutral">Expired {fmtDate(l.featuredUntil)}</Badge>
                        )
                      ) : (
                        <Badge tone="neutral">Not featured</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-[13.5px]">
                      {l.featuredPaymentId ? (
                        <Link
                          href={`/portal/payments/${l.featuredPaymentId}`}
                          className="text-ink underline decoration-gold underline-offset-4 hover:text-gold"
                        >
                          payment record
                        </Link>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <FeaturedManageActions
                        listingId={l.id}
                        featuredActive={active}
                        defaultDays={config.featuredDurationDays}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
