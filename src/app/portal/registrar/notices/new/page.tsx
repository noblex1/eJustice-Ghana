import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import { NoticeForm } from "./notice-form";
import { listCourts } from "@/lib/queries";

export const metadata = { title: "Create court notice" };

export default async function NewCourtNoticePage() {
  const user = await requireRole("registrar", "admin");
  const courts = await listCourts();

  const defaultCourtId =
    user.role === "registrar" && user.courtId ? user.courtId : courts[0]?.id ?? "";

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Create court notice"
        intro="Notify all affected counsel and litigants that a court will not sit on a specific date. Emails and in-app notifications are sent immediately upon publication."
        actions={
          <Link
            href="/portal/registrar/notices"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:bg-ink/5"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to notices
          </Link>
        }
      />

      <NoticeForm courts={courts} defaultCourtId={defaultCourtId} />
    </div>
  );
}
