import { z } from "zod";
import { COURT_TYPES } from "./constants";
import { Region } from "./types";

const name = z.string().trim().min(3, "Enter the full name").max(120);
const address = z.string().trim().min(5, "Enter an address").max(400);
const phone = z
  .string()
  .trim()
  .regex(/^[0+][0-9 ()-]{6,20}$/, "Enter a valid phone number");

export const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const signUpSchema = z.object({
  fullName: name,
  email: z.string().trim().email("Enter a valid email address"),
  phone: phone,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72),
});

export const claimantSchema = z.object({
  fullName: name,
  address: address,
  phone: phone,
  email: z.string().trim().email("Enter a valid email address"),
});

export const defendantSchema = z.object({
  fullName: name,
  address: address,
  email: z
    .union([z.literal(""), z.string().trim().email("Enter a valid email address")])
    .optional(),
});

export const claimDetailsSchema = z.object({
  courtId: z.string().min(1, "Choose the court you are filing in"),
  title: z
    .string()
    .trim()
    .min(8, "Give the claim a short title, e.g. 'Payment of outstanding invoice'")
    .max(140),
  amountClaimed: z.coerce
    .number()
    .positive("The amount claimed must be greater than zero")
    .max(999_999_999, "Amount exceeds the online filing limit"),
  description: z
    .string()
    .trim()
    .min(
      40,
      "Describe your claim in 40 characters or more so the registrar can review it",
    )
    .max(5000),
});

export const courtFormSchema = z.object({
  name: name,
  type: z.enum(COURT_TYPES),
  region: z.string().min(1, "Choose a region") as z.ZodType<Region>,
  district: z.string().trim().min(2, "Enter the district or municipality").max(120),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(5, "Enter a title").max(160),
  body: z.string().trim().min(20, "Enter the announcement text").max(4000),
  status: z.enum(["draft", "published"]),
});

export const resourceFormSchema = z.object({
  title: name,
  description: z.string().trim().min(10, "Add a short description").max(600),
  url: z.string().trim().url("Enter a valid URL"),
  category: z.enum(["law", "form", "guide"]),
});

export const hearingFormSchema = z.object({
  startsAt: z
    .string()
    .min(1, "Choose the date and time")
    .refine((s) => !Number.isNaN(new Date(s).getTime()), "Enter a valid date and time")
    .refine(
      (s) => new Date(s).getTime() > Date.now(),
      "The hearing must be in the future",
    ),
  durationMinutes: z.coerce
    .number()
    .int()
    .min(15, "At least 15 minutes")
    .max(480),
  type: z.enum(["directions", "mention", "trial", "judgment"]),
  location: z.string().trim().min(3, "Enter the location").max(200),
  note: z.string().trim().max(1000).optional(),
  isPublic: z.coerce.boolean().optional().default(false),
});

export const invitationFormSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  role: z.enum(["lawyer", "judge", "registrar", "admin"]),
  courtId: z.string().optional(),
});

export const acceptedMimeTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB per file

export const documentFormSchema = z.object({
  name: z.string().trim().min(3, "Name the document").max(160),
  kind: z.enum(["pleadings", "evidence", "correspondence", "other"]),
});

export function flattenIssues(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}
