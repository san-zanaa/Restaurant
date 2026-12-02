import { redirect } from "next/navigation";
import { isLocalAdminDevelopment } from "@/lib/admin-auth";
import { resolveRole } from "@/lib/role-verification";
import { AdminShell } from "@/components/admin/admin-shell";

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  // Role verification goes through restaurant-server (with a local fallback
  // when it is down). In `next dev` an anonymous request is allowed so the
  // console works without a provisioned account — same as the manager area.
  const resolution = await resolveRole();
  const isAdmin =
    (resolution.status === "verified" || resolution.status === "fallback") &&
    resolution.role === "admin";
  const devBypass = isLocalAdminDevelopment && resolution.status === "anonymous";

  if (!isAdmin && !devBypass) redirect("/signin?choice=admin");

  if (resolution.status === "anonymous") {
    return <AdminShell user={{ name: "Local Admin", email: "local-admin@development" }}>{children}</AdminShell>;
  }

  return (
    <AdminShell
      user={{
        name: resolution.name || "Admin",
        email: resolution.email || "",
      }}
    >
      {children}
    </AdminShell>
  );
}
