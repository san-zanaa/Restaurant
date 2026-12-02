import { redirect } from "next/navigation";
import { WaiterShell } from "@/components/waiter/waiter-shell";
import { getWaiterAccess } from "@/lib/waiter-auth";

export default async function WaiterLayout({ children }: { children: React.ReactNode }) {
  const access = await getWaiterAccess();
  if (!access) redirect("/signin?choice=staff");

  return <WaiterShell user={{ name: access.name || "Staff", email: access.email || "" }}>{children}</WaiterShell>;
}
