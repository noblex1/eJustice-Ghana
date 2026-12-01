"use client";

import Link from "next/link";
import { useActionState } from "react";

import { createCourtNoticeAction } from "@/app/actions/court-notice-actions";
import { Card, CardBody } from "@/components/ui/card";
import { Button, buttonStyles } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { COURT_NOTICE_REASON_OPTIONS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { ActionState } from "@/lib/action-state";
import type { Court } from "@/lib/types";

interface NoticeFormProps {
  courts: Court[];
  defaultCourtId: string;
  minDate: string;
  maxDate: string;
}

export function NoticeForm({ courts, defaultCourtId, minDate, maxDate }: NoticeFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    createCourtNoticeAction,
    {},
  );
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-6" aria-labelledby="notice-form-heading">
      <h2 id="notice-form-heading" className="sr-only">
        Court-not-sitting notice
      </h2>

      <div aria-live="polite" aria-atomic="true">
        {state.error && (
          <div className="mb-6 rounded-lg border border-danger/30 bg-danger/5 px-5 py-4" role="alert">
            <p className="text-[14px] font-medium text-danger">Notice not published</p>
            <p className="mt-1 text-[13.5px] text-text">{state.error}</p>
          </div>
        )}

        {state.ok && state.message && (
          <div className="mb-6 rounded-lg border border-success/30 bg-success/5 px-5 py-4" role="status">
            <p className="text-[14px] font-medium text-success">Notice published</p>
            <p className="mt-1 text-[13.5px] text-text">{state.message}</p>
            <Link
              href={state.id ? `/portal/registrar/notices/${state.id}` : "/portal/registrar/notices"}
              className={cn(buttonStyles({ variant: "ghost", size: "sm" }), "mt-3")}
            >
              View delivery log
            </Link>
          </div>
        )}
      </div>

      <Card>
        <CardBody>
          <h3 className="mb-4 text-[15px] font-semibold text-text">Court and date</h3>
          <div className="space-y-4">
            <Field label="Court" htmlFor="courtId" required error={errors.courtId}>
              <Select id="courtId" name="courtId" defaultValue={defaultCourtId} required>
                <option value="">Select court</option>
                {courts.map((court) => (
                  <option key={court.id} value={court.id}>
                    {court.name}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="Date court will not sit"
              htmlFor="courtDate"
              required
              error={errors.courtDate}
              hint="The notice covers every scheduled sitting at this court on this date."
            >
              <Input
                type="date"
                id="courtDate"
                name="courtDate"
                min={minDate}
                max={maxDate}
                required
              />
            </Field>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <h3 className="mb-4 text-[15px] font-semibold text-text">Reason and message</h3>
          <div className="space-y-4">
            <Field label="Reason" htmlFor="reason" required error={errors.reason}>
              <Select id="reason" name="reason" required defaultValue="">
                <option value="">Select reason</option>
                {COURT_NOTICE_REASON_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="Official message"
              htmlFor="message"
              required
              error={errors.message}
              hint="Explain why the court will not sit and what affected people should do. This appears in the email and portal alert."
            >
              <Textarea
                id="message"
                name="message"
                rows={4}
                required
                minLength={10}
                maxLength={2000}
                placeholder="Explain why the court will not sit and any instructions for affected parties…"
              />
            </Field>

            <Field
              label="Next sitting date (optional)"
              htmlFor="nextSittingAt"
              error={errors.nextSittingAt}
              hint="Only choose a date already confirmed by the registry. It must be after the cancelled sitting."
            >
              <Input type="date" id="nextSittingAt" name="nextSittingAt" min={minDate} max={maxDate} />
            </Field>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <h3 className="mb-2 text-[15px] font-semibold text-text">Additional recipients</h3>
          <p id="extra-recipient-help" className="mb-4 text-[13.5px] text-muted">
            Counsel and litigants linked to affected hearings are included automatically. Add anyone
            missing from the electronic case record, one person per line.
          </p>
          <Field
            label="Additional email recipients"
            htmlFor="extraRecipients"
            error={errors.extraRecipients}
            hint={'Supported: “Name <email@example.com>”, “Name | email@example.com | 024 000 0000”, or a bare email address.'}
          >
            <Textarea
              id="extraRecipients"
              name="extraRecipients"
              rows={5}
              maxLength={10000}
              aria-describedby="extra-recipient-help"
              placeholder={"Name <email@example.com>\nName | email@example.com | 024 000 0000\nemail@example.com"}
              className="font-mono text-[13px]"
            />
          </Field>
        </CardBody>
      </Card>

      <div className="rounded-lg border border-warning/30 bg-warning/5 p-4">
        <p className="text-[13px] font-medium text-text">Immediate delivery and cancellation</p>
        <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
          Publishing sends emails and portal alerts immediately. Affected hearings are marked
          vacated and registry schedule entries cancelled so the public list agrees with the notice.
          Review the court, date and message carefully.
        </p>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-line bg-sand/20 px-6 py-4">
        <Link
          href="/portal/registrar/notices"
          className={buttonStyles({ variant: "ghost", size: "md" })}
        >
          Cancel
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? "Publishing and sending…" : "Publish and notify"}
        </Button>
      </div>
    </form>
  );
}
