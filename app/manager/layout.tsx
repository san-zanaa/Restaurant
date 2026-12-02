import { redirect } from "next/navigation";
import { isManagerRequest } from "@/lib/manager-auth";
import { ManagerShell } from "@/components/manager/manager-shell";

export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  if (!(await isManagerRequest())) redirect("/signin?choice=staff");
  return <ManagerShell>{children}</ManagerShell>;
}
