"use client";

import { UserRound } from "lucide-react";
import { respondCounselVoidAction } from "@/app/actions/counsel-actions";

export interface CounselInvite {
  caseId: string;
  reference: string;
  title: string;
  partyName: string;
}

/** A lawyer's pending counsel engagements (Tier 2 #3): accept to join
 *  the case file, or decline so the party can invite other counsel. */
export function PendingCounselInvites({ invites }: { invites: CounselInvite[] }) {
  return (
    <section className="mt-6 rounded-lg border border-gold/40 bg-gold/5 p-5">
      <h2 className="flex items-center gap-2 font-label text-[11.5px] font-medium uppercase tracking-[0.12em] text-[#8a6d33]">
        <UserRound className="h-4 w-4 text-bronze" />
        Counsel engagement requests ({invites.length})
      </h2>
      <ul className="mt-4 flex flex-col gap-3">
        {invites.map((invite) => (
          <InviteRow key={invite.caseId} invite={invite} />
        ))}
      </ul>
    </section>
  );
}

function InviteRow({ invite }: { invite: CounselInvite }) {
  return (
    <li className="rounded-md border border-line bg-white px-4 py-3">
      <p className="font-serif text-[13px] font-medium text-gold">{invite.reference}</p>
      <p className="mt-0.5 text-[14.5px] font-medium text-ink">{invite.title}</p>
      <p className="mt-0.5 text-[13px] text-muted">
        {invite.partyName} asks you to appear as counsel of record.
      </p>
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <form action={respondCounselVoidAction}>
          <input type="hidden" name="caseId" value={invite.caseId} />
          <input type="hidden" name="decision" value="accept" />
          <button
            type="submit"
            className="rounded-md bg-ink px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-ink-raise"
          >
            Accept engagement
          </button>
        </form>
        <form action={respondCounselVoidAction}>
          <input type="hidden" name="caseId" value={invite.caseId} />
          <input type="hidden" name="decision" value="decline" />
          <button
            type="submit"
            className="rounded-md border border-line px-3.5 py-1.5 text-[12px] text-ink hover:bg-paper"
          >
            Decline
          </button>
        </form>
      </div>
    </li>
  );
}
