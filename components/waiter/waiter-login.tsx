"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import Link from "next/link";

export function WaiterLogin({ signedIn = false, disabled = false }: { signedIn?: boolean; disabled?: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const result = await authClient.signIn.email({ email, password });
    setBusy(false);
    if (result.error) {
      setError(result.error.message || "Could not sign in");
      return;
    }
    router.replace("/waiter");
    router.refresh();
    void fetch("/api/waiter/activity", { method: "POST" });
  };

  return <main className="mx-auto flex min-h-svh max-w-md items-center px-5 py-10">
    <section className="w-full rounded-3xl border border-border/70 bg-card p-6 shadow-lg">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-white shadow-sm">
          <Image src="/assets/Chef Hat Cutlery Emblem.png" alt="Restaurant logo" width={56} height={28} className="h-7 w-auto" />
        </div>
        <div><h1 className="text-xl font-extrabold">Waiter sign in</h1><p className="text-sm text-muted-foreground">Restaurant staff access</p></div>
      </div>
      {signedIn ? <div role="alert" className="rounded-xl border border-amber-400/40 bg-amber-50 p-3 text-sm text-amber-900">
        {disabled ? "This waiter profile is disabled. Contact the manager to restore access." : "This account does not have the Waiter role. Ask an administrator to provision your staff access."}
      </div> : <form onSubmit={submit} className="space-y-4">
        <label className="block space-y-1 text-sm font-medium">Email
          <input required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-xl border bg-background px-3 py-2.5" />
        </label>
        <label className="block space-y-1 text-sm font-medium">Password
          <input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 w-full rounded-xl border bg-background px-3 py-2.5" />
        </label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-ros-accent px-4 py-3 font-semibold text-white disabled:opacity-50">{busy ? "Signing in…" : "Sign in"}</button>
      </form>}
      {!signedIn && <Link href="/staff-onboard" className="mt-4 block text-center text-sm font-semibold text-ros-accent">Have a one-time invite code? Set up your account</Link>}
    </section>
  </main>;
}
