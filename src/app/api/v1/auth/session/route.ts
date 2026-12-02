import { getCurrentUser } from "@/lib/auth";
import { getUserOrganizations } from "@/lib/tenant";
import { ok } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ success: true, data: { user: null, organizations: [] } });
  const orgs = await getUserOrganizations(user.id);
  return ok({
    user,
    organizations: orgs.map((o) => ({
      id: o.organization.id,
      nameAr: o.organization.nameAr,
      slug: o.organization.slug,
      role: o.membership.role,
    })),
  });
}
