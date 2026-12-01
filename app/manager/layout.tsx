import Image from "next/image";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { isLocalManagerDevelopment } from "@/lib/manager-auth";
import { ManagerShell } from "@/components/manager/manager-shell";

export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  if (isLocalManagerDevelopment) return <ManagerShell>{children}</ManagerShell>;
  const session = await auth.api.getSession({ headers: await headers() });
  const role = session?.user && (session.user as typeof session.user & { role?: string }).role;
  if (role !== "manager" && role !== "admin") {
    return <main className="flex min-h-svh items-center justify-center bg-gradient-cream p-6">
      <section className="max-w-md rounded-3xl border bg-card p-8 text-center shadow-sm">
        <Image src="/assets/Chef Hat Cutlery Emblem.png" alt="Restaurant logo" width={72} height={48} className="mx-auto h-12 w-auto object-contain" />
        <h1 className="mt-4 text-xl font-bold">Manager access required</h1>
        <p className="mt-2 text-sm text-muted-foreground">This page is available to an authenticated manager account.</p>
      </section>
    </main>;
  }
  return <ManagerShell>{children}</ManagerShell>;
}
