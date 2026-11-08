import { requireActiveUser } from "@/lib/auth";
import { unreadNotificationCount } from "@/lib/queries";
import { adminMetrics } from "@/lib/queries";
import { AppShell, type NavItem } from "@/components/portal/app-shell";
import { SignOutButton } from "@/components/portal/sign-out-button";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireActiveUser();
  const unread = await unreadNotificationCount(user.id);
  const metrics = await adminMetrics();

  const items: NavItem[] = [{ href: "/portal", label: "Dashboard" }];

  if (user.role === "party" || user.role === "lawyer") {
    items.push(
      { href: "/portal/cases", label: "My cases" },
      { href: "/portal/cases/new", label: "File a claim" },
    );
  } else {
    items.push({ href: "/portal/cases", label: "Case files" });
  }

  if (user.role === "judge") {
    items.push({ href: "/portal/judge", label: "Judge dashboard" });
  }
  if (user.role === "registrar" || user.role === "admin") {
    items.push(
      { href: "/portal/registrar", label: "Filing queue", badge: metrics.awaitingReview || undefined },
      { href: "/portal/cause-list", label: "Cause list" },
    );
  }
  if (user.role !== "admin") {
    // staff hear their court's cases via case files + hearings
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
          { href: "/portal/admin/users", label: "Users & roles" },
          { href: "/portal/admin/invitations", label: "Invitations" },
          { href: "/portal/admin/directory", label: "Directory verification", badge: metrics.pendingLawyerListings || undefined },
          { href: "/portal/admin/courts", label: "Court directory" },
          { href: "/portal/admin/content", label: "Public content" },
          { href: "/portal/admin/judgments", label: "Judgments registry" },
          { href: "/portal/admin/audit", label: "Audit log" },
        ]
      : [];

  return (
    <AppShell
      user={{ fullName: user.fullName, role: user.role }}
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
