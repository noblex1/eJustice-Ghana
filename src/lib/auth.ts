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
import { Profile, Role } from "./types";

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

export async function requireRole(...roles: Role[]): Promise<Profile> {
  const user = await requireUser();
  if (!roles.includes(user.role) || user.status !== "active") {
    // Active roles only — suspended or insufficient roles never proceed.
    redirect("/portal?denied=1");
  }
  return user;
}

/* ---------------------------------------------------------------- */

export interface AuthResult {
  ok: boolean;
  error?: string;
  userId?: string;
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const db = getDB();
  const record = db.profiles.find(
    (p) => p.email.toLowerCase() === email.trim().toLowerCase(),
  );
  if (!record) return { ok: false, error: "Email or password is not correct." };
  if (record.status !== "active")
    return { ok: false, error: "This account is suspended. Contact an administrator." };
  const supplied = hash(password);
  if (
    supplied.length !== record.passwordHash.length ||
    !timingSafeEqual(Buffer.from(supplied), Buffer.from(record.passwordHash))
  ) {
    return { ok: false, error: "Email or password is not correct." };
  }
  const jar = await cookies();
  jar.set(COOKIE_NAME, makeToken(record.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: DAY,
    path: "/",
  });
  return { ok: true, userId: record.id };
}

export async function signOutUser(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

/** Public self-registration creates a "registered case party" account.
 *  Official roles (lawyer, judge, registrar, admin) are granted only
 *  through administrator invitations — never self-selected. */
export async function signUp(
  input: { fullName: string; email: string; phone: string; password: string },
): Promise<AuthResult> {
  return withDB((db) => {
    if (db.profiles.some((p) => p.email.toLowerCase() === input.email.toLowerCase())) {
      return { ok: false, error: "An account with this email already exists." };
    }
    const id = `u-${crypto.randomUUID().slice(0, 8)}`;
    db.profiles.push({
      id,
      email: input.email.toLowerCase(),
      fullName: input.fullName,
      phone: input.phone,
      role: "party",
      status: "active",
      createdAt: new Date().toISOString(),
      passwordHash: hash(input.password),
    });
    return { ok: true, userId: id };
  });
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
