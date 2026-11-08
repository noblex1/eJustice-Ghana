import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDB } from "@/lib/demo/store";
import { ROLE_LABELS } from "@/lib/constants";

export const metadata: Metadata = { title: "Accept invitation" };

export default async function AcceptInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const invitation = getDB().invitations.find((i) => i.token === token);
  if (!invitation || invitation.status === "revoked") notFound();

  // Mark accepted on first visit so the link cannot be replayed later.
  if (invitation.status === "pending") {
    invitation.status = "accepted";
    invitation.acceptedAt = new Date().toISOString();
  }

  const courtName = getDB().courts.find((c) => c.id === invitation.courtId)?.name;

  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col justify-center px-5 py-20">
      <div className="rounded-2xl border border-line bg-white p-8 shadow-xl md:p-10">
        <p className="font-label text-[11px] font-medium uppercase tracking-[0.14em] text-gold">
          eJustice Ghana
        </p>
        <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink md:text-4xl">
          Your official account is ready
        </h1>

        <p className="mt-4 text-[15px] leading-relaxed text-ink/80">
          An administrator has created an official{" "}
          <strong>{ROLE_LABELS[invitation.role] ?? invitation.role}</strong> account
          {courtName ? (
            <>
              {" "}at <strong>{courtName}</strong>
            </>
          ) : null}{" "}
          for the address <strong>{invitation.email}</strong>.
        </p>

        {invitation.tempPassword ? (
          <div className="mt-6 rounded-xl border border-gold/40 bg-paper p-5">
            <p className="font-label text-[11px] font-medium uppercase tracking-[0.12em] text-ink">
              First sign-in
            </p>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-[14.5px] leading-relaxed text-ink/90">
              <li>
                Go to{" "}
                <Link
                  href="/signin"
                  className="font-medium text-ink underline decoration-gold underline-offset-4 hover:text-gold"
                >
                  the sign-in page
                </Link>{" "}
                and enter your work email (<strong>{invitation.email}</strong>) together
                with the temporary password sent with this invitation.
              </li>
              <li>You will be asked to choose a new personal password immediately.</li>
              <li>Your dashboard opens for your role — keep the new password safe.</li>
            </ol>
            <p className="mt-4 rounded-lg border border-gold/30 bg-gold/10 px-4 py-3 text-[13px] font-medium text-ink" role="status">
              Demo mode notice: Brevo email delivery is not configured, so the
              temporary password for this invitation is{" "}
              <code className="rounded bg-white px-1.5 py-0.5 text-[13px] tracking-[0.06em]">
                {invitation.tempPassword}
              </code>
              .
            </p>
          </div>
        ) : (
          <p className="mt-6 rounded-xl border border-line bg-paper p-5 text-[14.5px] leading-relaxed text-ink/80">
            This invitation has already been collected. Ask the platform
            administrators if you have not received the credentials by email.
          </p>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/signin"
            className="inline-flex h-11 items-center rounded-lg bg-ink px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white transition-colors hover:bg-ink-raise"
          >
            Sign in
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-lg border border-line px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:border-gold hover:text-gold"
          >
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
