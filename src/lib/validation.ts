import { z } from "zod";
import { COURT_TYPES } from "./constants";
import { Region } from "./types";

const name = z.string().trim().min(3, "Enter the full name").max(120);
const address = z.string().trim().min(5, "Enter an address").max(400);
const phone = z
  .string()
  .trim()
  .regex(/^[0+][0-9 ()-]{6,20}$/, "Enter a valid phone number");

const email = z.string().trim().email("Enter a valid email address");

export const signInSchema = z.object({
  email,
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const CALLED_YEAR_MAX = new Date().getFullYear();

export const signUpSchema = z
  .object({
    fullName: name,
    email,
    phone: phone,
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72),
    /** Public self-selection is limited to citizens and practitioners. */
    role: z.enum(["party", "lawyer"]).default("party"),
    /** Lawyer professional section (required when role = lawyer). */
    ghanaBarNumber: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9/()\-. ]{4,40}$/, "Enter the Bar enrolment number")
      .optional()
      .or(z.literal("")),
    practice: z.string().trim().min(3, "Enter your firm or chambers name").max(160).optional().or(z.literal("")),
    /** Only legal practitioners supply a region (their directory
     *  listing). Case-party sign-up has no region field, so an empty
     *  value must validate — requiring it here made every public
     *  sign-up fail on an invisible field. */
    region: z.string().trim() as z.ZodType<Region>,
    town: z.string().trim().min(2, "Enter your town or city").max(120).optional().or(z.literal("")),
    areas: z.array(z.string()).optional(),
    calledYear: z.coerce.number().int().min(1950, "Enter a valid year").max(CALLED_YEAR_MAX, "Enter a valid year").optional(),
    photoUrl: z.string().max(600_000).optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.role !== "lawyer") return;
    const requireField = (key: string, issue: string) => {
      const value = (data as Record<string, unknown>)[key];
      if (typeof value !== "string" || value.trim().length === 0) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: [key], message: issue });
      }
    };
    requireField("ghanaBarNumber", "Enter your Ghana Bar enrolment number");
    requireField("practice", "Enter your firm or chambers name");
    requireField("region", "Choose a region");
    requireField("town", "Enter your town or city");
    if (!data.areas || data.areas.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["areas"],
        message: "Choose at least one practice area",
      });
    }
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z.string().min(8, "Password must be at least 8 characters").max(72),
    confirmPassword: z.string().min(1, "Repeat the new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords do not match",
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
  role: z.enum(["lawyer", "judge", "registrar", "staff", "admin"]),
  courtId: z.string().optional(),
});

export const acceptedMimeTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

/**
 * Per-file upload cap. Kept at 4 MB so a single server-action request
 * (multipart overhead included) stays under Vercel's 4.5 MB request-body
 * limit and under the `serverActions.bodySizeLimit` configured in
 * next.config.ts. Larger files would be rejected with HTTP 413 before the
 * action runs.
 */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB per file
export const MAX_UPLOAD_LABEL = "4 MB";
export const UPLOAD_TOO_LARGE_MESSAGE = `Files must be ${MAX_UPLOAD_LABEL} or smaller.`;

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
