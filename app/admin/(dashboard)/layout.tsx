import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { isLocalAdminDevelopment } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/admin-shell";

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  if (isLocalAdminDevelopment) {
    return <AdminShell user={{ name: "Local Admin", email: "local-admin@development" }}>{children}</AdminShell>;
  }

  const session = await auth.api.getSession({ headers: await headers() });
  const role = session?.user && (session.user as typeof session.user & { role?: string }).role;
  if (role !== "admin") redirect("/admin/signin");

  return (
    <AdminShell
      user={{
        name: session?.user.name || "Admin",
        email: session?.user.email || "",
      }}
    >
      {children}
    </AdminShell>
  );
}
