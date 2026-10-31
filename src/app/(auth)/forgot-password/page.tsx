import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Password recovery" };

export default function ForgotPasswordPage() {
  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="font-display text-3xl font-medium tracking-tight text-ink">
          Forgot your password?
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          Password recovery is handled by the platform&apos;s account provider.
        </p>
      </header>

      <div className="rounded-lg border border-line bg-white p-6">
        <p className="text-[15px] leading-relaxed text-muted">
          In the production configuration, a password reset link is emailed securely. While
          the platform runs on seeded demo accounts, no email provider is connected —{" "}
          <strong className="font-medium text-ink">use one of the demo accounts</strong> on
          the sign-in page, or contact an administrator for official account access.
        </p>
      </div>

      <p className="text-sm text-muted">
        <Link href="/" className="underline decoration-gold underline-offset-4">
          ← Back to the public portal
        </Link>
      </p>
    </div>
  );
}
