import { redirect } from "next/navigation";
import { isLocalManagerDevelopment } from "@/lib/manager-auth";
import { resolveRole } from "@/lib/role-verification";
import { ManagerShell } from "@/components/manager/manager-shell";

export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  // Role verification goes through restaurant-server (with a local fallback
  // when it is down). In `next dev` an anonymous request is allowed so the
  // manager area keeps working without a provisioned account.
  const resolution = await resolveRole();
  const isManager =
    (resolution.status === "verified" || resolution.status === "fallback") &&
    (resolution.role === "manager" || resolution.role === "admin");
  const devBypass = isLocalManagerDevelopment && resolution.status === "anonymous";

  if (!isManager && !devBypass) redirect("/signin?choice=staff");
  return <ManagerShell>{children}</ManagerShell>;
}
