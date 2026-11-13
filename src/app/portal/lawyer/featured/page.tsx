import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLawyerListingForUser, getServiceConfig } from "@/lib/queries/services";
import { formatGhs } from "@/lib/constants";
import { fmtDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FeaturedPayButton } from "./featured-pay-button";

export const metadata = { title: "Featured listing" };

export default async function LawyerFeaturedPage() {
  const user = await requireRole("lawyer");
  const listing = await getLawyerListingForUser(user.id);
  const config = await getServiceConfig();
  const active = !!listing?.featuredUntil && listing.featuredUntil > new Date().toISOString();

  return (
    <>
      <PageHeader
        title="Featured listing"
        intro="Registration on eJustice Ghana is free — featuring is optional. Put your practice in front of clients who need a lawyer right now."
      />

      {!listing ? (
        <Card>
          <CardBody>
            <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
              Create your directory listing first
            </h2>
            <p className="mt-3 text-[14.5px] leading-relaxed text-muted">
              Featuring promotes your public listing, so the listing must exist
              before you can feature it. Complete your professional profile — it
              takes a minute and registration is free.
            </p>
            <Link
              href="/portal/lawyer/profile"
              className="mt-4 inline-flex h-10 items-center rounded-md bg-ink px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise"
            >
              Go to lawyer profile
            </Link>
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
          {/* Benefits */}
          <section
            className="rounded-lg border border-gold/40 bg-gradient-to-br from-gold/10 via-white to-white p-7 shadow-[0_1px_2px_rgba(11,31,58,0.05)]"
            aria-label="Featured listing benefits"
          >
            <Badge tone="gold">Featured lawyers</Badge>
            <h2 className="mt-4 font-display text-[24px] font-medium leading-snug tracking-tight text-ink">
              Stand out where clients are searching
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">
              The Lawyers directory is the first stop for eJustice clients looking
              for representation. A featured listing places your practice at the
              top of that journey for the full promotional window.
            </p>
            <ul className="mt-6 flex flex-col gap-3 text-[14.5px] leading-relaxed text-ink">
              {[
                "Priority placement in the public Lawyers directory and the homepage featured section",
                "A gold “Featured” badge on your public profile",
                "More client enquiries through the platform's messaging system",
                "Full control — one payment, no subscription, no automatic renewal",
              ].map((benefit) => (
                <li key={benefit} className="flex items-start gap-3">
                  <span aria-hidden className="mt-[7px] size-2 shrink-0 rounded-full bg-gold" />
                  {benefit}
                </li>
              ))}
            </ul>
          </section>

          {/* Price / status */}
          <Card className="self-start">
            <CardHeader>
              <CardTitle>Your listing</CardTitle>
            </CardHeader>
            <CardBody className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <span className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                  Listing
                </span>
                <span className="text-[14.5px] font-medium text-ink">{listing.fullName}</span>
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
                <span className="font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                  Verification
                </span>
                <Badge tone={listing.verification === "verified" ? "success" : "warning"}>
                  {listing.verification === "verified" ? "Verified" : "Awaiting verification"}
                </Badge>
              </div>
              <div className="rounded-md border border-line bg-paper-shade/60 p-4 text-center">
                <p className="font-display text-[30px] font-medium tracking-tight text-ink">
                  {formatGhs(config.featuredLawyerPrice)}
                </p>
                <p className="mt-1 font-label text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                  per {config.featuredDurationDays} days · via PayBay
                </p>
              </div>

              {active ? (
                <>
                  <p className="text-center text-[14px] text-muted">
                    Featured until{" "}
                    <span className="font-medium text-ink">{fmtDate(listing.featuredUntil!)}</span>
                  </p>
                  <FeaturedPayButton lawyerId={listing.id} label="Extend listing" />
                </>
              ) : (
                <>
                  {listing.featuredUntil && (
                    <p className="text-center text-[13.5px] text-muted">
                      Previous featured window ended {fmtDate(listing.featuredUntil)}.
                    </p>
                  )}
                  <FeaturedPayButton lawyerId={listing.id} label="Get featured" />
                </>
              )}

              <p className="text-center text-[12.5px] leading-relaxed text-muted">
                Payment opens a secure PayBay checkout. Registration on eJustice
                Ghana is free — featuring is entirely optional.
              </p>
            </CardBody>
          </Card>
        </div>
      )}
    </>
  );
}
