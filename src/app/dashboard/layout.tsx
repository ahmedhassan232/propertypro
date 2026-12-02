import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { and, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getCurrentOrganization, getUserOrganizations } from "@/lib/tenant";
import { AppShell } from "@/components/layout";
import { ROLE_TEMPLATES } from "@/lib/permissions";
import { OrgBranchSwitcher } from "@/components/org-switcher";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const ctx = await getCurrentOrganization();
  if (!ctx) {
    redirect("/register");
  }
  const [orgs, jar, unreadRows] = await Promise.all([
    getUserOrganizations(user.id),
    cookies(),
    db
      .select({ c: count() })
      .from(notifications)
      .where(and(eq(notifications.userId, user.id), eq(notifications.isRead, false)))
      .catch(() => [{ c: 0 }]),
  ]);

  const initialLocale = jar.get("pp_locale")?.value === "en" ? "en" : "ar";
  const roleLabel = ROLE_TEMPLATES[ctx.role]?.ar || ctx.role;
  const notifCount = Number(unreadRows[0]?.c || 0);

  return (
    <AppShell
      orgName={ctx.organization.nameAr}
      userName={user.name}
      userRole={roleLabel}
      notifCount={notifCount}
      initialLocale={initialLocale}
      isSuperAdmin={user.isSuperAdmin}
    >
      <div className="mb-5">
        <OrgBranchSwitcher
          orgs={orgs.map((o) => ({ id: o.organization.id, nameAr: o.organization.nameAr, role: o.membership.role }))}
          activeOrgId={ctx.organizationId}
        />
      </div>
      {children}
    </AppShell>
  );
}
