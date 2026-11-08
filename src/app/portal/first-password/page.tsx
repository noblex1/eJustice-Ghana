import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { PasswordForm } from "../profile/password-form";

export const metadata = { title: "Choose your password" };

/**
 * Stand-in stop for invited officials: they signed in with the temporary
 * password delivered by email and must replace it before continuing.
 * Their role landing follows immediately after the change.
 */
export default async function FirstPasswordPage() {
  await requireUser();
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 md:px-8">
      <PageHeader
        title="Choose your password"
        intro="You signed in with a temporary password. Please replace it now — your dashboard opens immediately afterwards."
      />
      <div className="rounded-xl border border-gold/40 bg-gold/10 p-4 text-[13.5px] font-medium text-ink">
        Security notice: this temporary password is valid for this sign-in
        only and is deactivated as soon as you change it.
      </div>
      <Card className="mt-6">
        <CardBody>
          <PasswordForm />
        </CardBody>
      </Card>
    </main>
  );
}
