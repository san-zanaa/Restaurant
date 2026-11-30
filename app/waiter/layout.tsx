import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { WaiterLogin } from "@/components/waiter/waiter-login";
import { WaiterShell } from "@/components/waiter/waiter-shell";
import { isActiveWaiterUser, isLocalWaiterDevelopment } from "@/lib/waiter-auth";

export default async function WaiterLayout({ children }: { children: React.ReactNode }) {
  if (isLocalWaiterDevelopment) {
    return <WaiterShell user={{ name: "Local Waiter", email: "local@localhost" }}>{children}</WaiterShell>;
  }

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return <WaiterLogin />;
  const role = (session.user as typeof session.user & { role?: string }).role;
  if (role !== "waiter") return <WaiterLogin signedIn />;
  if (!(await isActiveWaiterUser(session.user.id))) return <WaiterLogin disabled />;
  return <WaiterShell user={{ name: session.user.name, email: session.user.email }}>{children}</WaiterShell>;
}
