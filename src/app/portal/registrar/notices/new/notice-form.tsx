"use client";

import { useActionState } from "react";
import { createCourtNoticeAction } from "@/app/actions/court-notice-actions";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { COURT_NOTICE_REASON_OPTIONS } from "@/lib/constants";
import type { Court } from "@/lib/types";

interface NoticeFormProps {
  courts: Court[];
  defaultCourtId: string;
}

export function NoticeForm({ courts, defaultCourtId }: NoticeFormProps) {
  const [state, formAction, pending] = useActionState(createCourtNoticeAction, {});

  const today = new Date().toISOString().slice(0, 10);
  const minDate = today;
  const maxDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  return (
    <form action={formAction} className="space-y-6">
      {state.error && (
        <div className="rounded-lg border border-error/30 bg-error/5 px-5 py-4">
          <p className="text-[14px] font-medium text-error">Error creating notice</p>
          <p className="mt-1 text-[13.5px] text-text">{state.error}</p>
        </div>
      )}

      {state.ok && state.message && (
        <div className="rounded-lg border border-success/30 bg-success/5 px-5 py-4">
          <p className="text-[14px] font-medium text-success">Notice published</p>
          <p className="mt-1 text-[13.5px] text-text">{state.message}</p>
          <p className="mt-3">
            <a href="/portal/registrar/notices">
              <Button size="sm" variant="ghost">View all notices</Button>
            </a>
          </p>
        </div>
      )}

      <Card>
        <CardBody>
          <h2 className="mb-4 text-[15px] font-semibold text-text">Court and date</h2>

          <div className="space-y-4">
            <div>
              <label htmlFor="courtId" className="mb-1.5 block text-[13.5px] font-medium text-text">
                Court
              </label>
              <select
                id="courtId"
                name="courtId"
                defaultValue={defaultCourtId}
                required
                className="h-10 w-full rounded-md border border-line bg-white px-3 text-[14px]"
              >
                <option value="">Select court</option>
                {courts.map((court) => (
                  <option key={court.id} value={court.id}>
                    {court.name}
                  </option>
                ))}
              </select>
              <input
                type="hidden"
                name="courtName"
                value={courts.find((c) => c.id === defaultCourtId)?.name ?? ""}
              />
            </div>

            <div>
              <label htmlFor="courtDate" className="mb-1.5 block text-[13.5px] font-medium text-text">
                Date court will not sit <span className="text-error">*</span>
              </label>
              <input
                type="date"
                id="courtDate"
                name="courtDate"
                min={minDate}
                max={maxDate}
                required
                className="h-10 w-full rounded-md border border-line bg-white px-3 text-[14px]"
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-[13.5px] font-medium text-text">
                <input
                  type="checkbox"
                  name="wholeCourt"
                  value="true"
                  className="h-4 w-4 rounded border-line"
                />
                Entire court not sitting (all cases affected)
              </label>
              <p className="mt-1 text-[12px] text-muted">
                If checked, the notice applies to the entire court. Otherwise, only scheduled
                hearings on this date are affected.
              </p>
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <h2 className="mb-4 text-[15px] font-semibold text-text">Reason and message</h2>

          <div className="space-y-4">
            <div>
              <label htmlFor="reason" className="mb-1.5 block text-[13.5px] font-medium text-text">
                Reason <span className="text-error">*</span>
              </label>
              <select
                id="reason"
                name="reason"
                required
                className="h-10 w-full rounded-md border border-line bg-white px-3 text-[14px]"
              >
                <option value="">Select reason</option>
                {COURT_NOTICE_REASON_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="message" className="mb-1.5 block text-[13.5px] font-medium text-text">
                Official message <span className="text-error">*</span>
              </label>
              <textarea
                id="message"
                name="message"
                rows={4}
                required
                placeholder="Explain why the court will not sit and any instructions for affected parties..."
                className="w-full rounded-md border border-line bg-white px-3 py-2 text-[14px] leading-relaxed"
              />
              <p className="mt-1 text-[12px] text-muted">
                This message will be shown in emails and in-app notifications.
              </p>
            </div>

            <div>
              <label
                htmlFor="nextSittingAt"
                className="mb-1.5 block text-[13.5px] font-medium text-text"
              >
                Next sitting date (optional)
              </label>
              <input
                type="date"
                id="nextSittingAt"
                name="nextSittingAt"
                min={minDate}
                max={maxDate}
                className="h-10 w-full rounded-md border border-line bg-white px-3 text-[14px]"
              />
              <p className="mt-1 text-[12px] text-muted">
                If known, specify when affected matters will next be listed.
              </p>
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <h2 className="mb-4 text-[15px] font-semibold text-text">Additional recipients</h2>
          <p className="mb-4 text-[13.5px] text-muted">
            All counsel and litigants on record for scheduled hearings are automatically included.
            You can add extra recipients here (one per line):
          </p>

          <textarea
            name="extraRecipients"
            rows={6}
            placeholder={`Name <email@example.com>
Name | email@example.com | 024 000 0000
email@example.com`}
            className="w-full rounded-md border border-line bg-white px-3 py-2 font-mono text-[13px] leading-relaxed"
          />
          <p className="mt-1 text-[12px] text-muted">
            Supported formats: "Name &lt;email@example.com&gt;" or "Name | email | phone"
          </p>
        </CardBody>
      </Card>

      <div className="flex items-center justify-end gap-3 border-t border-line bg-sand/20 px-6 py-4">
        <a href="/portal/registrar/notices">
          <Button type="button" variant="ghost">Cancel</Button>
        </a>
        <Button type="submit" disabled={pending}>
          {pending ? "Publishing notice..." : "Publish notice"}
        </Button>
      </div>

      <div className="rounded-lg border border-warning/30 bg-warning/5 p-4">
        <p className="text-[13px] font-medium text-text">
          <span className="text-warning">⚠</span> Immediate delivery
        </p>
        <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
          Emails and in-app notifications are sent immediately when you publish this notice. Review
          all details carefully before proceeding.
        </p>
      </div>
    </form>
  );
}
