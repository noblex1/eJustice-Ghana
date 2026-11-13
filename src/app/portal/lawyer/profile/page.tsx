import { requireRole } from "@/lib/auth";
import { getLawyerListingForUser } from "@/lib/queries/services";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { REGIONS } from "@/lib/constants";
import { lawyerPracticeAreas } from "@/lib/queries";
import { LawyerProfileForm } from "./lawyer-profile-form";

export const metadata = { title: "Lawyer profile" };

export default async function LawyerProfilePage() {
  const user = await requireRole("lawyer");
  const listing = (await getLawyerListingForUser(user.id)) ?? null;
  const verified = listing?.verification === "verified";

  return (
    <>
      <PageHeader
        title="Lawyer profile"
        intro="Your professional listing in the public Lawyers directory. Registration on eJustice Ghana is free — profiles are verified by administrators before they appear publicly."
        actions={
          <Badge tone={verified ? "success" : "warning"}>
            {verified ? "Verified" : "Awaiting verification"}
          </Badge>
        }
      />

      {listing ? (
        <p className="-mt-2 mb-6 max-w-2xl text-[14px] leading-relaxed text-muted">
          {verified
            ? "Your listing is verified and shown in the public directory. Keep the details below current."
            : "A registry administrator will verify your bar enrolment before your listing is published. You can complete the profile in the meantime."}
        </p>
      ) : (
        <p className="-mt-2 mb-6 max-w-2xl text-[14px] leading-relaxed text-muted">
          You do not have a directory listing yet. Saving this form creates one from
          your account details — it then goes to administrators for verification.
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardBody>
            <LawyerProfileForm
              fullName={user.fullName}
              phone={user.phone ?? ""}
              areas={[...lawyerPracticeAreas]}
              regions={[...REGIONS]}
              listing={
                listing && {
                  practice: listing.practice,
                  region: listing.region,
                  town: listing.town,
                  areas: listing.areas,
                  phone: listing.phone ?? "",
                  contactAddress: listing.contactAddress ?? "",
                  experienceYears: listing.experienceYears,
                  qualifications: listing.qualifications ?? [],
                  bio: listing.bio ?? "",
                }
              }
            />
          </CardBody>
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardBody>
              <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
                Verification
              </h2>
              <p className="mt-3 text-[14.5px] leading-relaxed text-muted">
                eJustice Ghana never publishes unverified professional identities.
                Administrators confirm your Ghana Bar enrolment against the
                General Legal Council roll before your listing appears in the
                public directory.
              </p>
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <h2 className="font-label text-[13px] font-medium uppercase tracking-[0.12em] text-ink">
                Profile photo
              </h2>
              <p className="mt-3 text-[14.5px] leading-relaxed text-muted">
                Your profile photo is managed on the{" "}
                <a href="/portal/profile" className="text-ink underline decoration-gold underline-offset-4 hover:text-gold">
                  Profile page
                </a>
                . The same photo appears on your public listing once verified.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
