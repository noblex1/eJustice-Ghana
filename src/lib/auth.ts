/**
 * Authentication.
 *
 * The target architecture is Supabase Auth (see `src/lib/supabase/` and
 * `supabase/migrations/`). Until official credentials are configured the
 * app runs in demo mode: a signed, httpOnly session cookie backed by the
 * clearly-labelled demo store. No confidential data should ever be run
 * through demo mode.
 */
import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, timingSafeEqual } from "crypto";
import { withDB, getDB } from "./demo/store";
import { hash } from "./demo/seed";
import { writeAudit } from "./audit";
import { sendPasswordChangedEmail } from "./email";
import { LawyerListing, Profile, Role } from "./types";

const COOKIE_NAME = "ejustice_session";
const DAY = 60 * 60 * 24;

function secret(): string {
  return process.env.DEMO_SESSION_SECRET ?? "ejustice-demo-secret";
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("hex").slice(0, 32);
}

function makeToken(profileId: string): string {
  return `${Buffer.from(profileId).toString("base64url")}.${sign(profileId)}`;
}

function readToken(token: string | undefined): string | null {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot < 0) return null;
  const idBase64 = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const id = Buffer.from(idBase64, "base64url").toString("utf8");
  const expected = sign(id);
  if (
    sig.length === expected.length &&
    timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
  ) {
    return id;
  }
  return null;
}

export async function getSessionUser(): Promise<Profile | null> {
  const jar = await cookies();
  const id = readToken(jar.get(COOKIE_NAME)?.value);
  if (!id) return null;
  const record = getDB().profiles.find((p) => p.id === id);
  if (!record) return null;
  const { passwordHash: _ph, ...profile } = record;
  void _ph;
  return profile as Profile;
}

export async function requireUser(): Promise<Profile> {
  const user = await getSessionUser();
  if (!user) redirect("/signin");
  return user;
}

/**
 * Standard portal gate: signs in and additionally refuses every portal
 * route while a temporary password is still in force (hard enforcement —
 * the layout banner alone is not security). The only bypassing page is
 * /portal/first-password, which authenticates via `requireUser`.
 */
export async function requireActiveUser(): Promise<Profile> {
  const user = await requireUser();
  if (user.mustChangePassword) redirect("/portal/first-password");
  return user;
}

export async function requireRole(...roles: Role[]): Promise<Profile> {
  const user = await requireActiveUser();
  if (!roles.includes(user.role) || user.status !== "active") {
    // Active roles only — suspended or insufficient roles never proceed.
    redirect("/portal?denied=1");
  }
  return user;
}

/* ---------------------------------------------------------------- */

/** Sign-in throttling (demo mode): 5 failed attempts per email within
 *  15 minutes locks sign-out for that window. Replaced wholesale by
 *  Supabase Auth's platform protections at cutover. */
const attemptWindowMs = 15 * 60 * 1000;
const maxAttempts = 5;
const failures = new Map<string, { count: number; firstAt: number }>();

function throttleKey(email: string): string {
  return email.trim().toLowerCase();
}

export function isThrottled(email: string): boolean {
  const entry = failures.get(throttleKey(email));
  if (!entry) return false;
  if (Date.now() - entry.firstAt > attemptWindowMs) {
    failures.delete(throttleKey(email));
    return false;
  }
  return entry.count >= maxAttempts;
}

function recordFailure(email: string): void {
  const key = throttleKey(email);
  const now = Date.now();
  const entry = failures.get(key);
  if (!entry || now - entry.firstAt > attemptWindowMs) {
    failures.set(key, { count: 1, firstAt: now });
    return;
  }
  entry.count += 1;
}

function clearFailures(email: string): void {
  failures.delete(throttleKey(email));
}

/** Seconds until the lock expires (for the error message). */
export function throttleRemainingSeconds(email: string): number {
  const entry = failures.get(throttleKey(email));
  if (!entry) return 0;
  return Math.max(1, Math.ceil((attemptWindowMs - (Date.now() - entry.firstAt)) / 1000));
}

export interface AuthResult {
  ok: boolean;
  error?: string;
  userId?: string;
  /** Used by the sign-in action to land on the correct dashboard. */
  role?: Role;
  mustChangePassword?: boolean;
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  if (isThrottled(email)) {
    return {
      ok: false,
      error: `Too many failed attempts. Try again in about ${Math.ceil(throttleRemainingSeconds(email) / 60)} minute(s).`,
    };
  }
  const db = getDB();
  const record = db.profiles.find(
    (p) => p.email.toLowerCase() === email.trim().toLowerCase(),
  );
  if (!record) {
    recordFailure(email);
    return { ok: false, error: "Email or password is not correct." };
  }
  if (record.status !== "active")
    return { ok: false, error: "This account is suspended. Contact an administrator." };
  const supplied = hash(password);
  if (
    supplied.length !== record.passwordHash.length ||
    !timingSafeEqual(Buffer.from(supplied), Buffer.from(record.passwordHash))
  ) {
    recordFailure(email);
    return { ok: false, error: "Email or password is not correct." };
  }
  clearFailures(email);
  const jar = await cookies();
  jar.set(COOKIE_NAME, makeToken(record.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: DAY,
    path: "/",
  });
  return {
    ok: true,
    userId: record.id,
    role: record.role,
    mustChangePassword: record.mustChangePassword === true,
  };
}

export async function signOutUser(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

/** Landing route per role (RBAC post-login routing). */
export function landingForRole(role: Role | undefined): string {
  switch (role) {
    case "judge":
      return "/portal/judge";
    case "registrar":
      return "/portal/registrar";
    case "admin":
      return "/portal/admin";
    default:
      return "/portal";
  }
}

/** Public self-registration creates a "registered case party" account;
 *  lawyers additionally receive a public directory listing that is held
 *  as pending until an administrator verifies the bar enrolment.
 *  Official roles (judge, registrar, admin) are granted only through
 *  administrator invitations — never self-selected. */
export interface SignUpLawyerInput {
  ghanaBarNumber: string;
  practice: string;
  region: string;
  town: string;
  areas: string[];
  calledYear?: number;
}

export async function signUp(
  input: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    role: "party" | "lawyer";
    photoUrl?: string;
  },
  lawyer?: SignUpLawyerInput,
): Promise<AuthResult> {
  return withDB((db) => {
    if (db.profiles.some((p) => p.email.toLowerCase() === input.email.toLowerCase())) {
      return { ok: false, error: "An account with this email already exists." };
    }
    if (
      input.role === "lawyer" &&
      lawyer &&
      db.lawyers.some(
        (l) =>
          (l.ghanaBarNumber ?? "").toUpperCase() ===
          lawyer.ghanaBarNumber.toUpperCase(),
      )
    ) {
      return { ok: false, error: "This Ghana Bar number is already registered." };
    }

    const id = `u-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    db.profiles.push({
      id,
      email: input.email.toLowerCase(),
      fullName: input.fullName,
      phone: input.phone,
      role: input.role,
      status: "active",
      createdAt: now,
      passwordHash: hash(input.password),
      photoUrl: input.photoUrl || undefined,
    });

    if (input.role === "lawyer" && lawyer) {
      // User-directory integration: drafting the public record is
      // automatic, publication is not — verification is an official act.
      db.lawyers.push({
        id: `lw-${crypto.randomUUID().slice(0, 8)}`,
        userId: id,
        fullName: input.fullName,
        practice: lawyer.practice,
        region: lawyer.region as LawyerListing["region"],
        town: lawyer.town,
        areas: lawyer.areas as LawyerListing["areas"],
        phone: input.phone,
        email: input.email.toLowerCase(),
        calledYear: lawyer.calledYear,
        ghanaBarNumber: lawyer.ghanaBarNumber,
        photoUrl: input.photoUrl || undefined,
        verification: "pending",
        createdAt: now,
      });
    }

    // Let administrators know a verification item or new member arrived.
    for (const admin of db.profiles.filter((p) => p.role === "admin")) {
      db.notifications.push({
        id: `n-${crypto.randomUUID().slice(0, 10)}`,
        userId: admin.id,
        title: input.role === "lawyer" ? "New lawyer listing" : "New account",
        body:
          input.role === "lawyer"
            ? `${input.fullName} registered as a legal practitioner. Their directory listing is awaiting verification.`
            : `${input.fullName} (case party) created an account.`,
        link: input.role === "lawyer" ? "/portal/admin/directory" : "/portal/admin/users",
        readAt: null,
        createdAt: now,
      });
    }

    writeAudit({
      actorId: id,
      actorLabel: input.fullName,
      action: "account.created",
      targetType: "profile",
      targetId: id,
      detail: `Role: ${input.role}`,
    });
    return { ok: true, userId: id, role: input.role };
  });
}

/** Password change performed by the signed-in user themself. */
export async function changeOwnPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<AuthResult> {
  return withDB((db) => {
    const record = db.profiles.find((p) => p.id === userId);
    if (!record) return { ok: false, error: "Account not found." };
    const supplied = hash(currentPassword);
    if (
      supplied.length !== record.passwordHash.length ||
      !timingSafeEqual(Buffer.from(supplied), Buffer.from(record.passwordHash))
    ) {
      return { ok: false, error: "Your current password is not correct." };
    }
    record.passwordHash = hash(newPassword);
    record.mustChangePassword = false;
    writeAudit({
      actorId: record.id,
      actorLabel: record.fullName,
      action: "account.password_changed",
      targetType: "profile",
      targetId: record.id,
    });
    void sendNotifyPasswordChanged(record.email, record.fullName);
    return { ok: true, userId: record.id };
  });
}

async function sendNotifyPasswordChanged(email: string, fullName: string): Promise<void> {
  try {
    await sendPasswordChangedEmail({
      to: email,
      fullName,
      when: new Date().toLocaleString("en-GB", { timeZone: "Africa/Accra" }),
    });
  } catch (err) {
    console.error("[email] password-change confirmation failed:", err);
  }
}

export async function startSession(profileId: string): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE_NAME, makeToken(profileId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: DAY,
    path: "/",
  });
}
