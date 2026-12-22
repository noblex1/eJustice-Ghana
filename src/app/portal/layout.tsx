import { requireUser } from "@/lib/auth";
import { unreadNotificationCount, adminMetrics, getCourt } from "@/lib/queries";
import {
  applicationMetrics,
  unreadMessageCount,
} from "@/lib/queries/services";
import { AppShell, type NavItem } from "@/components/portal/app-shell";
import { SignOutButton } from "@/components/portal/sign-out-button";
import { profileRoleLabel } from "@/lib/court-levels";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Sign-in only: /portal/first-password must stay reachable while a
  // temporary password is still in force (it also lives under this
  // layout). Every portal PAGE enforces requireActiveUser itself, and
  // requireRole does the same, so the hard gate holds everywhere else.
  const user = await requireUser();
  // Badge counts are auxiliary: a transient read failure in one optional
  // table must never take down the whole portal route with a 500.
  async function safeRead<T>(label: string, read: () => Promise<T>, fallback: T): Promise<T> {
    try {
      return await read();
    } catch (error) {
      console.error(`[portal-layout] ${label} failed:`, error);
      return fallback;
    }
  }
  const [unread, apps, messagesUnread] = await Promise.all([
    safeRead("notifications unread count", () => unreadNotificationCount(user.id), 0),
    safeRead("application metrics", () => applicationMetrics(), {
      total: 0,
      submitted: 0,
      underReview: 0,
      awaitingInfo: 0,
      processing: 0,
      submittedToCourt: 0,
      completed: 0,
      rejected: 0,
      unpaid: 0,
      pendingVerification: 0,
    }),
    safeRead("messages unread count", () => unreadMessageCount(user.id), 0),
  ]);
  const metrics = adminMetrics();
  const court = user.courtId ? getCourt(user.courtId) : undefined;
  const isOfficial = user.role === "registrar" || user.role === "judge";
  const items: NavItem[] = [{ href: "/portal", label: "Dashboard" }];

  if (user.role === "party" || user.role === "lawyer") {
    items.push(
      { href: "/portal/cases", label: "My cases" },
      { href: "/portal/cases/new", label: "File a claim" },
    );
  } else {
    items.push({ href: "/portal/cases", label: "Case files" });
  }

  /* Services platform navigation. */
  if (user.role === "party" || user.role === "lawyer") {
    items.push(
      { href: "/portal/applications", label: "My applications" },
      { href: "/portal/apply", label: "Apply for case filing" },
    );
  }
  if (user.role === "staff" || user.role === "admin") {
    items.push(
      { href: "/portal/staff", label: "Applications queue", badge: apps.submitted + apps.underReview || undefined },
      { href: "/portal/staff/hearings", label: "Hearing schedules" },
      { href: "/portal/staff/assistance", label: "Assistance requests" },
    );
  }
  if (user.role === "lawyer") {
    items.push(
      { href: "/portal/lawyer/profile", label: "Lawyer profile" },
      { href: "/portal/lawyer/featured", label: "Get featured" },
    );
  }
  // Messages for staff and clients only (admin excluded - operational communication is staff's responsibility)
  if (user.role !== "admin") {
    items.push(
      { href: "/portal/messages", label: "Messages", badge: messagesUnread || undefined },
    );
  }

  /* Court-specific workbenches. The route is shared; the court the
   * official is attached to decides what it shows. */
  if (isOfficial) {
    items.push({ href: "/portal/court", label: "My court" });
  }
  if (user.role === "judge") {
    items.push({ href: "/portal/judge", label: "Judicial docket" });
  }
  if (user.role === "registrar" || user.role === "admin") {
    items.push(
      { href: "/portal/registrar", label: "Filing queue", badge: metrics.awaitingReview || undefined },
      { href: "/portal/cause-list", label: "Cause list" },
      { href: "/portal/registrar/notices", label: "Court notices" },
      { href: "/portal/registrar/reminders", label: "Hearing reminders" },
    );
  }
  if (user.role === "admin") {
    items.push({ href: "/portal/court", label: "Court overview" });
  }
  items.push(
    { href: "/portal/virtual-services", label: "Virtual Services" },
    { href: "/portal/draft", label: "eJustice Draft" },
    { href: "/portal/drafts", label: "Drafts" },
    { href: "/portal/hearings", label: "Hearings" },
    { href: "/portal/notifications", label: "Notifications", badge: unread || undefined },
    { href: "/portal/profile", label: "Profile" },
  );

  const adminItems: NavItem[] =
    user.role === "admin"
      ? [
          { href: "/portal/chief-justice", label: "Chief Justice Dashboard" },
          { href: "/portal/admin", label: "Overview & reports" },
          { href: "/portal/admin/case-types", label: "Case types & fees" },
          { href: "/portal/admin/payments", label: "Payments & receipts" },
          { href: "/portal/admin/featured", label: "Featured listings" },
          { href: "/portal/admin/users", label: "Users & roles" },
          { href: "/portal/admin/invitations", label: "Invitations" },
          { href: "/portal/admin/directory", label: "Directory verification", badge: metrics.pendingLawyerListings || undefined },
          { href: "/portal/admin/courts", label: "Courts & levels" },
          { href: "/portal/admin/content", label: "Public content" },
          { href: "/portal/admin/judgments", label: "Judgments registry" },
          { href: "/portal/admin/audit", label: "Audit log" },
        ]
      : [];

  return (
    <AppShell
      user={{
        fullName: user.fullName,
        role: user.role,
        roleLabel: profileRoleLabel(user, court),
        courtName: court?.name,
      }}
      items={items}
      adminItems={adminItems}
      unread={unread}
      signOut={<SignOutButton />}
      banner={
        user.mustChangePassword
          ? { tone: "warn", text: "You are using a temporary password. Change it now on your profile — the password form is highlighted there." }
          : undefined
      }
    >
      {children}
    </AppShell>
  );
}
