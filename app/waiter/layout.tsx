import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { WaiterLogin } from "@/components/waiter/waiter-login";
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
    return <WaiterLogin signedIn />;
  }

  if (resolution.status === "anonymous") {
    if (devBypass) return <WaiterShell user={{ name: "Local Waiter", email: "local@localhost" }}>{children}</WaiterShell>;
    return <WaiterLogin />;
  }

  if (!isWaiter) {
    // Signed in but not a waiter.
    return <WaiterLogin signedIn />;
  }

  const session = await auth.api.getSession({ headers: await headers() });
  if (session?.user && resolution.role === "waiter" && !(await isActiveWaiterUser(session.user.id))) {
    return <WaiterLogin disabled />;
  }

  return <WaiterShell user={{ name: resolution.name || session?.user?.name || "Waiter", email: resolution.email || session?.user?.email || "" }}>{children}</WaiterShell>;
}
