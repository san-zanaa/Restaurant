import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { WaiterShell } from "@/components/waiter/waiter-shell";
import { isActiveWaiterUser, isLocalWaiterDevelopment } from "@/lib/waiter-auth";
import { resolveRole } from "@/lib/role-verification";

export default async function WaiterLayout({ children }: { children: React.ReactNode }) {
  // Role verification goes through restaurant-server (with a local fallback
  // when it is down). In `next dev` an anonymous request is allowed.
  const resolution = await resolveRole();
  const isWaiter =
    (resolution.status === "verified" || resolution.status === "fallback") &&
    (resolution.role === "waiter" || resolution.role === "admin");
  const devBypass = isLocalWaiterDevelopment && resolution.status === "anonymous";

  if (resolution.status === "rejected") {
    redirect("/signin?choice=staff");
  }

  if (resolution.status === "anonymous") {
    if (devBypass) return <WaiterShell user={{ name: "Local Staff", email: "local@localhost" }}>{children}</WaiterShell>;
    redirect("/signin?choice=staff");
  }

  if (!isWaiter) {
    // Signed in but not a waiter.
    redirect("/signin?choice=staff");
  }

  const session = await auth.api.getSession({ headers: await headers() });
  if (session?.user && resolution.role === "waiter" && !(await isActiveWaiterUser(session.user.id))) {
    redirect("/signin?choice=staff");
  }

  return <WaiterShell user={{ name: resolution.name || session?.user?.name || "Staff", email: resolution.email || session?.user?.email || "" }}>{children}</WaiterShell>;
}
