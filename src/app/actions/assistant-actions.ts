"use server";

/**
 * Public AI assistant endpoint — consumed by the floating widget on all
 * public pages. No session required (it is a public information
 * assistant), but every reply passes through the guarded engine.
 */
import { z } from "zod";
import { answerAssistant, type AssistantReply } from "@/lib/assistant";

const schema = z.object({
  question: z.string().trim().min(1, "Type a question first.").max(2000, "Keep the question under 2000 characters."),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(8000),
      }),
    )
    .max(20)
    .optional(),
});

export async function askAssistantAction(payload: {
  question: string;
  history?: { role: "user" | "assistant"; content: string }[];
}): Promise<AssistantReply> {
  try {
    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      return {
        reply: "Please type a short question (up to 2000 characters) and I will do my best to help.",
        kind: "error",
      };
    }
    return await answerAssistant(parsed.data.question, parsed.data.history ?? []);
  } catch (err) {
    console.error("[assistant] askAssistantAction failed:", err);
    return {
      reply: "Something went wrong on our side. Please try again in a moment.",
      kind: "error",
    };
  }
}
