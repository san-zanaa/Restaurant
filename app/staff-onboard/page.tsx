"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export default function StaffOnboardPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [existingAccount, setExistingAccount] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const check = await fetch("/api/waiter/onboard", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, validateOnly: true }) });
      const validation = await check.json();
      if (!check.ok) throw new Error(validation.error || "This code is invalid or expired.");
      if (existingAccount) {
        const login = await authClient.signIn.email({ email, password });
        if (login.error) throw new Error(login.error.message || "Could not sign in.");
      } else {
        const signup = await authClient.signUp.email({ name, email, password });
        if (signup.error) throw new Error(signup.error.message || "Could not create account.");
      }
      const response = await fetch("/api/waiter/onboard", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not validate invite.");
      router.replace("/waiter"); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not complete onboarding."); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto flex min-h-svh max-w-md items-center px-5 py-10"><section className="w-full rounded-3xl border bg-card p-6 shadow-lg"><h1 className="text-xl font-extrabold">Staff onboarding</h1><p className="mt-1 text-sm text-muted-foreground">Use the one-time code from your manager. Codes expire in four hours.</p><form onSubmit={(e) => void submit(e)} className="mt-5 space-y-4">
    {!existingAccount && <Entry label="Full name" value={name} onChange={setName} />}<Entry label="Email" type="email" value={email} onChange={setEmail} /><Entry label={existingAccount ? "Password" : "Create password"} type="password" value={password} onChange={setPassword} /><Entry label="One-time code" value={code} onChange={setCode} />{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<button disabled={busy || password.length < 8 || code.length !== 10} className="w-full rounded-xl bg-ros-accent px-4 py-3 font-bold text-white disabled:opacity-50">{busy ? "Setting up…" : existingAccount ? "Link staff access" : "Create staff account"}</button>
    </form><button type="button" onClick={() => setExistingAccount((x) => !x)} className="mt-3 w-full text-center text-xs font-semibold text-muted-foreground">{existingAccount ? "I need to create an account" : "I already have an account"}</button><Link href="/signin?choice=staff" className="mt-4 block text-center text-sm font-semibold text-ros-accent">Back to staff sign in</Link></section></main>;
}
function Entry({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) { return <label className="block space-y-1 text-sm font-medium">{label}<input required type={type} value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-xl border bg-background px-3 py-2.5" /></label>; }
