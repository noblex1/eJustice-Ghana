/**
 * Transactional email (Brevo).
 *
 * Uses Brevo's HTTP Transactional API (POST /v3/smtp/email) — no SMTP
 * ports or local daemon needed. When `BREVO_API_KEY` is not configured
 * the app stays fully functional in demo mode: messages are appended to
 * a clearly-labelled local outbox (`.data/outbox.json`) and logged, so
 * invitation and notification flows can be exercised end to end.
 *
 * Server-only: the API key must never reach the browser bundle.
 */
import "server-only";
import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), ".data");
const OUTBOX_FILE = path.join(DATA_DIR, "outbox.json");

interface OutboxMessage {
  at: string;
  to: string;
  subject: string;
  mode: "brevo" | "demo-outbox";
  html: string;
}

export interface OutgoingEmail {
  to: string;
  toName?: string;
  subject: string;
  html: string;
}

function brevoConfigured(): boolean {
  return Boolean(process.env.BREVO_API_KEY);
}

function sender(): { email: string; name: string } {
  return {
    email: process.env.BREVO_SENDER_EMAIL ?? "no-reply@ejustice.demo",
    name: process.env.BREVO_SENDER_NAME ?? "eJustice Ghana",
  };
}

async function deliver(email: OutgoingEmail): Promise<"brevo" | "demo-outbox"> {
  const subject = email.subject;
  if (!brevoConfigured()) {
    const message: OutboxMessage = {
      at: new Date().toISOString(),
      to: email.to,
      subject,
      mode: "demo-outbox",
      html: email.html,
    };
    try {
      const previous: OutboxMessage[] = fs.existsSync(OUTBOX_FILE)
        ? JSON.parse(fs.readFileSync(OUTBOX_FILE, "utf8"))
        : [];
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(
        OUTBOX_FILE,
        JSON.stringify([...previous.slice(-199), message], null, 2),
        "utf8",
      );
    } catch {
      // The outbox is a debugging aid — delivering must never throw.
    }
    console.log(
      `[email:demo-outbox] to=${email.to} subject="${subject}" (Brevo not configured)`,
    );
    return "demo-outbox";
  }

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY as string,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: sender(),
      to: [{ email: email.to, name: email.toName }],
      subject,
      htmlContent: email.html,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error(`[email:brevo] ${res.status} failed: ${body.slice(0, 300)}`);
    throw new Error(`Brevo send failed (${res.status}).`);
  }
  console.log(`[email:brevo] to=${email.to} subject="${subject}"`);
  return "brevo";
}

/* Template helpers ---------------------------------------------------- */

function page(title: string, bodyHtml: string, ctaHref?: string, ctaLabel?: string): string {
  const cta =
    ctaHref && ctaLabel
      ? `<table role="presentation" style="margin:28px 0 8px;"><tr><td style="background-color:#0b1f3a;border-radius:8px;">
<a href="${ctaHref}" style="display:inline-block;padding:12px 22px;font-family:Segoe UI,Arial,sans-serif;font-size:13px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#faf8f3;text-decoration:none;">${ctaLabel}</a>
</td></tr></table>`
      : "";
  return `<!doctype html><html><body style="margin:0;background-color:#faf8f3;">
<div style="max-width:560px;margin:0 auto;padding:32px 24px;font-family:Segoe UI,Arial,sans-serif;color:#0b1f3a;">
  <p style="font-size:13px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#b9975b;margin:0 0 4px;">eJustice Ghana</p>
  <h1 style="font-size:22px;font-weight:600;margin:0 0 20px;">${title}</h1>
  <div style="font-size:15px;line-height:1.6;color:#3d4a5c;">${bodyHtml}</div>
  ${cta}
  <hr style="border:none;border-top:1px solid #e3ddd0;margin:28px 0 16px;" />
  <p style="font-size:12px;color:#8a8578;margin:0;">Judicial Service of Ghana — official electronic justice platform. If you did not expect this email, please ignore it.</p>
</div></body></html>`;
}

/* Notifications ------------------------------------------------------- */

const ROLE_LABELS: Record<string, string> = {
  lawyer: "Lawyer",
  judge: "Judge / Magistrate",
  registrar: "Registrar",
  admin: "Administrator",
};

/** Invitation email: the official account exists already; the temporary
 *  password is delivered here and must be changed on first sign-in. */
export async function sendInvitationEmail(input: {
  to: string;
  fullName: string;
  role: string;
  courtName?: string;
  tempPassword: string;
  acceptUrl: string;
}): Promise<void> {
  await deliver({
    to: input.to,
    toName: input.fullName,
    subject: "Your eJustice Ghana official account",
    html: page(
      "Your official account is ready",
      `<p>Hello ${escapeHtml(input.fullName)},</p>
       <p>an administrator has created an official <strong>${ROLE_LABELS[input.role] ?? input.role}</strong> account for you${input.courtName ? ` at <strong>${escapeHtml(input.courtName)}</strong>` : ""}.</p>
       <table role="presentation" style="width:100%;background-color:#ffffff;border:1px solid #e3ddd0;border-radius:10px;margin:18px 0;"><tr><td style="padding:16px 20px;font-size:14px;line-height:1.7;">
         <strong>Login email</strong><br/>${escapeHtml(input.to)}<br/>
         <strong>Temporary password</strong><br/><code style="font-size:16px;letter-spacing:0.05em;">${escapeHtml(input.tempPassword)}</code>
       </td></tr></table>
       <p style="background-color:#fdf6e9;border:1px solid #e9d9b4;border-radius:8px;padding:12px 16px;font-size:13.5px;">For your security this temporary password is valid for first sign-in only. You will be required to choose a new password immediately after logging in.</p>`,
      input.acceptUrl,
      "Accept your invitation",
    ),
  });
}

/** Password-change confirmation. */
export async function sendPasswordChangedEmail(input: {
  to: string;
  fullName: string;
  when: string;
}): Promise<void> {
  await deliver({
    to: input.to,
    toName: input.fullName,
    subject: "Your eJustice Ghana password was changed",
    html: page(
      "Password changed",
      `<p>Hello ${escapeHtml(input.fullName)},</p>
       <p>your eJustice Ghana account password was changed on <strong>${escapeHtml(input.when)}</strong>.</p>
       <p style="font-size:13.5px;color:#8a2b2b;">If you did not make this change, contact the platform administrators immediately.</p>`,
    ),
  });
}

/** Welcome message after public signup. */
export async function sendWelcomeEmail(input: {
  to: string;
  fullName: string;
  role: "party" | "lawyer";
}): Promise<void> {
  const listingNote =
    input.role === "lawyer"
      ? `<p style="background-color:#fdf6e9;border:1px solid #e9d9b4;border-radius:8px;padding:12px 16px;font-size:13.5px;">Your public directory listing has been created and is marked <strong>pending verification</strong>. The registry confirms your bar enrolment before the listing appears in the public Lawyers directory.</p>`
      : "";
  await deliver({
    to: input.to,
    toName: input.fullName,
    subject: "Welcome to eJustice Ghana",
    html: page(
      "Welcome to eJustice Ghana",
      `<p>Hello ${escapeHtml(input.fullName)},</p>
       <p>your account was created successfully. You can now sign in to file claims, follow case progress and receive official notifications.</p>
       ${listingNote}`,
      `/signin`,
      "Sign in",
    ),
  });
}

/* Court sittings (circular JS/2026/012) -------------------------------- */

function absoluteUrl(pathname: string): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return pathname.startsWith("http") ? pathname : `${base}${pathname}`;
}

/**
 * "Court will not sit" notice. Sent immediately to every counsel and
 * litigant on record when a registrar declares that a court cannot sit
 * (circular JS/2026/012, "Proactive communication" + "Approved channels").
 */
export async function sendCourtNoticeEmail(input: {
  to: string;
  toName: string;
  reference: string;
  courtName: string;
  courtDate: string; // already formatted for display
  reasonLabel: string;
  message: string;
  nextSitting?: string; // already formatted for display
  cases: Array<{ reference: string; title: string }>;
  portalUrl: string;
}): Promise<"brevo" | "demo-outbox"> {
  const caseRows =
    input.cases.length > 0
      ? `<p style="margin:18px 0 6px;font-weight:600;color:#0b1f3a;">Affected matters</p>
         <table role="presentation" style="width:100%;border-collapse:collapse;font-size:13.5px;">
           ${input.cases
             .map(
               (c) =>
                 `<tr><td style="padding:7px 0;border-bottom:1px solid #e3ddd0;"><strong>${escapeHtml(c.reference)}</strong> — ${escapeHtml(c.title)}</td></tr>`,
             )
             .join("")}
         </table>`
      : "";
  const nextSitting = input.nextSitting
    ? `<p style="margin:14px 0 0;"><strong>Next sitting:</strong> ${escapeHtml(input.nextSitting)}</p>`
    : `<p style="margin:14px 0 0;">The registry will publish the new date. Watch your portal notifications and this email address.</p>`;

  return deliver({
    to: input.to,
    toName: input.toName,
    subject: `No sitting — ${input.courtName}, ${input.courtDate}`,
    html: page(
      "The court will not sit",
      `<p>Hello ${escapeHtml(input.toName)},</p>
       <p>This is an official notice from the registry. The court will <strong>not sit</strong> on the date below. Please do not attend.</p>
       <table role="presentation" style="width:100%;background-color:#ffffff;border:1px solid #e3ddd0;border-radius:10px;margin:18px 0;"><tr><td style="padding:16px 20px;font-size:14px;line-height:1.8;">
         <strong>Court</strong><br/>${escapeHtml(input.courtName)}<br/>
         <strong>Date</strong><br/>${escapeHtml(input.courtDate)}<br/>
         <strong>Reason</strong><br/>${escapeHtml(input.reasonLabel)}
       </td></tr></table>
       <p>${escapeHtml(input.message)}</p>
       ${nextSitting}
       ${caseRows}
       <p style="font-size:12.5px;color:#8a8578;margin-top:20px;">Notice reference ${escapeHtml(input.reference)}. Issued by the court registry through eJustice Ghana.</p>`,
      absoluteUrl(input.portalUrl),
      "Open your portal",
    ),
  });
}

/** Immediate email when a hearing is scheduled, moved or vacated. */
export async function sendHearingNoticeEmail(input: {
  to: string;
  toName: string;
  caseReference: string;
  caseTitle: string;
  heading: string;
  detail: string;
  when?: string;
  location?: string;
  portalUrl: string;
}): Promise<"brevo" | "demo-outbox"> {
  const rows = [
    input.when ? `<strong>Date and time</strong><br/>${escapeHtml(input.when)}<br/>` : "",
    input.location ? `<strong>Location</strong><br/>${escapeHtml(input.location)}<br/>` : "",
  ].join("");
  return deliver({
    to: input.to,
    toName: input.toName,
    subject: `${input.heading} — ${input.caseReference}`,
    html: page(
      input.heading,
      `<p>Hello ${escapeHtml(input.toName)},</p>
       <p><strong>${escapeHtml(input.caseReference)}</strong> — ${escapeHtml(input.caseTitle)}</p>
       ${rows ? `<table role="presentation" style="width:100%;background-color:#ffffff;border:1px solid #e3ddd0;border-radius:10px;margin:18px 0;"><tr><td style="padding:16px 20px;font-size:14px;line-height:1.8;">${rows}</td></tr></table>` : ""}
       <p>${escapeHtml(input.detail)}</p>`,
      absoluteUrl(input.portalUrl),
      "Open your portal",
    ),
  });
}

/* ------------------------------------------------------------------ */

/** Reminder email: one message per person per reminder kind, listing every
 *  sitting covered (circular JS/2026/012, "timely notices"). */
export async function sendHearingReminderEmail(input: {
  to: string;
  toName: string;
  kind: "day_before" | "morning_of";
  /** Already formatted for display (date, time, court, location). */
  matters: Array<{
    reference: string;
    title: string;
    courtName: string;
    location: string;
    when: string;
  }>;
  portalUrl: string;
}): Promise<"brevo" | "demo-outbox"> {
  const heading =
    input.kind === "day_before" ? "Your hearing is tomorrow" : "Your hearing is today";
  const rows = input.matters
    .map((m) => {
      const place = [m.courtName, m.location].filter((part) => part && part.trim()).join(" · ");
      return `<tr><td style="padding:10px 0;border-bottom:1px solid #e3ddd0;font-size:14px;line-height:1.7;">
           <strong>${escapeHtml(m.reference)}</strong> — ${escapeHtml(m.title)}<br/>
           ${escapeHtml(m.when)} · ${escapeHtml(place)}
         </td></tr>`;
    })
    .join("");

  return deliver({
    to: input.to,
    toName: input.toName,
    subject: `${heading} — ${input.matters[0]?.reference ?? "court reminder"}`,
    html: page(
      heading,
      `<p>Hello ${escapeHtml(input.toName)},</p>
       <p>This is your scheduled-hearing reminder from the court registry.</p>
       <table role="presentation" style="width:100%;border-collapse:collapse;margin:18px 0;">${rows}</table>
       <p>Please attend on time with any documents you were asked to bring. If the court cannot sit, you will receive an immediate cancellation notice at this email address and in your portal — do not travel if you receive one.</p>`,
      absoluteUrl(input.portalUrl),
      "Open your portal",
    ),
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
