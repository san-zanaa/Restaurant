import { redirect } from "next/navigation";
import { hasAdminAccess } from "@/lib/admin-auth";
import { resolveRole } from "@/lib/role-verification";
import { AdminShell } from "@/components/admin/admin-shell";

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const resolution = await resolveRole();
  if (resolution.status === "anonymous" || resolution.status === "rejected" || !hasAdminAccess(resolution.role)) {
    redirect("/signin?choice=admin");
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
