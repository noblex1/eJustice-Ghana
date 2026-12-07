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
import { authSupabase, isSupabaseAuthMode } from "./supabase/auth";
import type { ProfileRow, SignupMetadata } from "./supabase/profile-mapper";
import { profileFromRow } from "./supabase/profile-mapper";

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
  if (isSupabaseAuthMode()) return getSupabaseSessionUser();

  // Demo fall-back path: signed, httpOnly cookie into the demo store.
  const jar = await cookies();
  const id = readToken(jar.get(COOKIE_NAME)?.value);
  if (!id) return null;
  const record = getDB().profiles.find((p) => p.id === id);
  if (!record) return null;
  const { passwordHash: _ph, ...profile } = record;
  void _ph;
  return profile as Profile;
}

/** Supabase Auth session: verify the JWT from the ssr cookies, then
 *  load the profile row through RLS (users read their own profile),
 *  plus every court affiliation (migration 0014 court_membersships). */
async function getSupabaseSessionUser(): Promise<Profile | null> {
  const supabase = await authSupabase();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const { data: row, error: rowError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .maybeSingle();
  if (rowError) {
    console.error("[auth] profile lookup failed:", rowError.message);
    return null;
  }
  if (!row) return null;
  // Affiliations: primary + additional courts. Absent table (pre-0014
  // projects) simply leaves the primary court in force.
  const { data: memberships } = await supabase
    .from("court_membersships")
    .select("court_id")
    .eq("profile_id", data.user.id);
  const courtIds = (memberships ?? [])
    .map((m) => (m as { court_id: string | null }).court_id ?? undefined)
    .filter((id): id is string => Boolean(id));
  return profileFromRow(row as ProfileRow, courtIds);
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
  /** Supabase mode: the project requires email confirmation before a
   *  session is issued; the UI should show a "check your inbox" state. */
  confirmationPending?: boolean;
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  if (!isSupabaseAuthMode()) return demoSignIn(email, password);
  // Supabase Auth handles brute-force protection / throttling at the
  // platform level; the demo throttle applies to the demo path only.
  const supabase = await authSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    const message = error?.message ?? "";
    if (/not confirmed/i.test(message))
      return { ok: false, error: "Confirm your email address first — check your inbox." };
    return { ok: false, error: "Email or password is not correct." };
  }
  const { data: row } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .maybeSingle();
  if (row && (row as ProfileRow).status !== "active") {
    return { ok: false, error: "This account is suspended. Contact an administrator." };
  }
  const profile = row ? profileFromRow(row as ProfileRow) : null;
  return {
    ok: true,
    userId: data.user.id,
    role: profile?.role,
    mustChangePassword: profile?.mustChangePassword === true,
  };
}

async function demoSignIn(email: string, password: string): Promise<AuthResult> {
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
  if (isSupabaseAuthMode()) {
    await (await authSupabase()).auth.signOut();
    return;
  }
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
    case "staff":
      return "/portal/staff";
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
/** Supabase Auth path: creates the auth.users row; the 0009
 *  provisioning trigger then creates profiles + the pending lawyer
 *  listing + admin notifications from the signup metadata. */
async function supabaseSignUp(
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
  const supabase = await authSupabase();

  if (input.role === "lawyer" && lawyer) {
    // Bar numbers are globally unique in the lawyers registry.
    const { data: dup } = await supabase
      .from("lawyers")
      .select("id")
      .ilike("ghana_bar_number", lawyer.ghanaBarNumber)
      .limit(1);
    if (dup && dup.length > 0) {
      return { ok: false, error: "This Ghana Bar number is already registered." };
    }
  }

  const metadata: SignupMetadata = {
    full_name: input.fullName,
    phone: input.phone,
    role: input.role,
  };
  if (input.role === "lawyer" && lawyer) {
    metadata.bar_number = lawyer.ghanaBarNumber;
    metadata.practice = lawyer.practice;
    metadata.region = lawyer.region;
    metadata.town = lawyer.town;
    metadata.areas = lawyer.areas;
    metadata.called_year = lawyer.calledYear;
  }
  if (input.photoUrl) metadata.photo_url = input.photoUrl;

  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: { data: metadata },
  });
  if (error || !data.user) {
    const message = error?.message ?? "";
    if (/already registered|already been registered/i.test(message))
      return { ok: false, error: "An account with this email already exists." };
    return { ok: false, error: message || "Could not create the account." };
  }

  // When email confirmation is enabled the session is null until the
  // user confirms; profiles are created by the provisioning trigger at
  // confirm-time in that configuration.
  const { data: row } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!row) {
    return {
      ok: true,
      userId: data.user.id,
      role: input.role,
      confirmationPending: true,
    };
  }
  const profile = row ? profileFromRow(row as ProfileRow) : null;
  return {
    ok: true,
    userId: data.user.id,
    role: profile?.role ?? input.role,
    // Email-confirmation projects leave the session null until the
    // user clicks the confirm link.
    confirmationPending: data.session == null,
  };
}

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
  if (isSupabaseAuthMode()) return supabaseSignUp(input, lawyer);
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
  if (isSupabaseAuthMode()) {
    const supabase = await authSupabase();
    // Verify the current password against Supabase Auth first.
    const { data, error } = await supabase.auth.signInWithPassword({
      email: (await supabase.auth.getUser()).data.user?.email ?? "",
      password: currentPassword,
    });
    if (error || !data.user) {
      return { ok: false, error: "Your current password is not correct." };
    }
    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
    if (updateError) {
      return { ok: false, error: updateError.message };
    }
    // Clear the forced first-password-change flag (must be on the row
    // the user owns; the trigger-or-invitation set it).
    await supabase.rpc("clear_must_change");
    void sendNotifyPasswordChanged(
      data.user.email ?? "",
      (await getSupabaseSessionUser())?.fullName ?? "",
    );
    return { ok: true, userId: data.user.id };
  }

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
