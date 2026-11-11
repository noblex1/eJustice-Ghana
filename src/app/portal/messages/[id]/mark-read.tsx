"use client";

/** Marks every message in the conversation as read once, on mount. */
import { useEffect } from "react";
import { markConversationReadAction } from "@/app/actions/messaging-actions";

export function MarkRead({ conversationId }: { conversationId: string }) {
  useEffect(() => {
    void markConversationReadAction({ conversationId });
  }, [conversationId]);
  return null;
}
