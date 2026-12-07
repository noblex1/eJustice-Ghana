"use client";

import { useActionState } from "react";
import { UserRound } from "lucide-react";
import {
  inviteCounselStateAction,
  disengageCounselStateAction,
} from "@/app/actions/counsel-actions";

type Feedback = { ok?: boolean; error?: string; message?: string };

/** Counsel representation controls on a case party (Tier 2 #3).
 *  - No representation yet: the party identifies a lawyer by Ghana Bar
 *    enrolment number or platform email and invites them.
 *  - "active": the engaged lawyer is named; the party may end the
 *    engagement (which unlocks inviting another counsel). */
export function CounselPanel({
  caseId,
  partyIndex,
  repLawyerStatus,
  counselName,
}: {
  caseId: string;
  partyIndex: number;
  repLawyerStatus?: "invited" | "active" | "declined";
  counselName?: string;
}) {
  const [inviteState, inviteAction, inviting] = useActionState<Feedback, FormData>(
    inviteCounselStateAction,
    {},
  );
  const [endState, endAction, ending] = useActionState<Feedback, FormData>(
    disengageCounselStateAction,
    {},
  );

  if (repLawyerStatus === "active" && counselName) {
    return (
      <div className="mt-2 rounded-md border border-line bg-white px-3 py-2.5">
        <p className="flex items-center gap-2 text-[13px] text-ink">
          <UserRound className="h-4 w-4 text-bronze" />
          <span>
            Counsel on record: <span className="font-medium">{counselName}</span>
          </span>
        </p>
        <form action={endAction} className="mt-2 flex flex-wrap items-center gap-2">
          <input type="hidden" name="caseId" value={caseId} />
          <input type="hidden" name="partyIndex" value={partyIndex} />
          <button
            type="submit"
            disabled={ending}
            className="rounded border border-line px-2.5 py-1 text-[12px] text-ink hover:bg-paper disabled:opacity-60"
          >
            {ending ? "Ending…" : "End representation"}
          </button>
          {endState.error && <span className="text-[12px] font-medium text-danger">{endState.error}</span>}
          {endState.ok && <span className="text-[12px] font-medium text-success">{endState.message}</span>}
        </form>
      </div>
    );
  }

  if (repLawyerStatus === "invited") {
    return (
      <p className="mt-2 rounded-md border border-line bg-white px-3 py-2.5 text-[13px] text-muted">
        Counsel invitation sent{counselName ? ` to ${counselName}` : ""} — awaiting their response in
        the lawyer dashboard.
      </p>
    );
  }

  return (
    <form action={inviteAction} className="mt-2 flex flex-wrap items-center gap-2">
      <input type="hidden" name="caseId" value={caseId} />
      <input type="hidden" name="partyIndex" value={partyIndex} />
      <input
        name="identifier"
        placeholder="Invite counsel — Bar number or email"
        className="h-9 w-full rounded-md border border-line bg-white px-3 text-[13px] placeholder:text-muted/70 sm:w-72"
      />
      <button
        type="submit"
        disabled={inviting}
        className="rounded-md bg-ink px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-ink-raise disabled:opacity-60"
      >
        {inviting ? "Sending…" : "Send invite"}
      </button>
      {inviteState.error && (
        <p className="w-full text-[12px] font-medium text-danger" role="alert">
          {inviteState.error}
        </p>
      )}
      {inviteState.ok && (
        <p className="w-full text-[12px] font-medium text-success" role="status">
          {inviteState.message}
        </p>
      )}
    </form>
  );
}
