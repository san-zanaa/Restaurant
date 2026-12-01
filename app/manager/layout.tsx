import Image from "next/image";
import Link from "next/link";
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

  if (!isManager && !devBypass) {
    return <main className="flex min-h-svh items-center justify-center bg-gradient-cream p-6">
      <section className="max-w-md rounded-3xl border bg-card p-8 text-center shadow-sm">
        <Image src="/assets/Chef Hat Cutlery Emblem.png" alt="Restaurant logo" width={72} height={48} className="mx-auto h-12 w-auto object-contain" />
        <h1 className="mt-4 text-xl font-bold">Manager access required</h1>
        <p className="mt-2 text-sm text-muted-foreground">This page is available to an authenticated manager account.</p>
        <Link href="/manager/signin" className="mt-4 inline-block text-sm font-semibold text-ros-accent">Sign in as manager</Link>
      </section>
    </main>;
  }
  return <ManagerShell>{children}</ManagerShell>;
}
