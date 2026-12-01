import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { requireRole } from "@/lib/auth";
import { listCourts } from "@/lib/queries";
import { toCourtDateInput } from "@/lib/court-notices";
import { PageHeader } from "@/components/ui/page-header";
import { NoticeForm } from "./notice-form";

export const metadata = { title: "Create court notice" };

export default async function NewCourtNoticePage() {
  const user = await requireRole("registrar", "admin");
  const courts = listCourts().filter(
    (court) => user.role === "admin" || court.id === user.courtId,
  );
  const defaultCourtId = user.role === "registrar" ? user.courtId ?? "" : courts[0]?.id ?? "";
  const now = new Date();
  const nextYear = new Date(now);
  nextYear.setFullYear(nextYear.getFullYear() + 1);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Create court notice"
        intro="Notify affected counsel and litigants immediately when a court cannot sit. The registry can publish today’s emergency notice or an announced future cancellation."
        actions={
          <Link
            href="/portal/registrar/notices"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md px-5 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-ink transition-colors hover:bg-ink/5"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
            Back to notices
          </Link>
        }
      />

      <NoticeForm
        courts={courts}
        defaultCourtId={defaultCourtId}
        minDate={toCourtDateInput(now)}
        maxDate={toCourtDateInput(nextYear)}
      />
    </div>
  );
}
