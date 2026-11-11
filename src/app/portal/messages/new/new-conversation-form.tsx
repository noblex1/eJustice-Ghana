"use client";

/** Start-conversation form — creates the thread, then routes to it. */
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { startConversationStateAction } from "@/app/actions/messaging-actions";
import { Field, Input, Textarea } from "@/components/ui/form";

export function NewConversationForm({
  context,
  contextRef,
  lawyerId,
  defaultSubject,
}: {
  context: string;
  contextRef?: string;
  lawyerId?: string;
  defaultSubject: string;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(startConversationStateAction, {});
  const routedRef = useRef(false);

  useEffect(() => {
    if (!routedRef.current && state.ok && state.values?.conversationId) {
      routedRef.current = true;
      router.push(`/portal/messages/${state.values.conversationId}`);
    }
  }, [state, router]);

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="context" value={context} />
      {contextRef && <input type="hidden" name="contextRef" value={contextRef} />}
      {lawyerId && <input type="hidden" name="lawyerId" value={lawyerId} />}

      <Field label="Subject" htmlFor="subject" required hint="A short headline so the right person picks it up.">
        <Input
          id="subject"
          name="subject"
          required
          minLength={4}
          maxLength={160}
          defaultValue={defaultSubject}
        />
      </Field>

      <Field
        label="Your message"
        htmlFor="firstMessage"
        required
        hint="Describe your enquiry. The more detail you give, the quicker you get a useful reply."
      >
        <Textarea id="firstMessage" name="firstMessage" required maxLength={4000} className="min-h-36" />
      </Field>

      {state.error && (
        <p className="text-[13.5px] font-medium text-danger" role="alert">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-11 w-fit items-center rounded-md bg-ink px-6 font-label text-[12px] font-medium uppercase tracking-[0.08em] text-white hover:bg-ink-raise disabled:opacity-60"
      >
        {pending ? "Starting…" : "Start conversation"}
      </button>
    </form>
  );
}
