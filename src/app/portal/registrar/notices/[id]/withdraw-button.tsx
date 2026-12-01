"use client";

import { useActionState } from "react";

import { withdrawCourtNoticeStateAction } from "@/app/actions/court-notice-actions";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/action-state";

export function WithdrawNoticeButton({ noticeId }: { noticeId: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    withdrawCourtNoticeStateAction,
    {},
  );

  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (
          !window.confirm(
            "Withdraw this public notice? Emails already sent cannot be recalled, and affected sittings will remain cancelled.",
          )
        ) {
          event.preventDefault();
        }
      }}
      className="mt-6 border-t border-line pt-4"
    >
      <input type="hidden" name="noticeId" value={noticeId} />
      <div aria-live="polite" aria-atomic="true">
        {state.error && <p className="mb-2 text-[13px] text-danger" role="alert">{state.error}</p>}
        {state.message && <p className="mb-2 text-[13px] text-success" role="status">{state.message}</p>}
      </div>
      <Button type="submit" variant="danger" size="sm" disabled={pending || state.ok}>
        {pending ? "Withdrawing…" : "Withdraw notice"}
      </Button>
    </form>
  );
}
