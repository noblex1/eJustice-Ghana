/**
 * Request contract for the public assistant, shared by the streaming
 * route handler and the server action so both enforce identical limits.
 */
import { z } from "zod";

export const assistantRequestSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, "Type a question first.")
    .max(2000, "Keep the question under 2000 characters."),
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

export type AssistantRequest = z.infer<typeof assistantRequestSchema>;
