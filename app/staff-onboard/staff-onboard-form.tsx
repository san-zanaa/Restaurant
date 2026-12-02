"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import type { SocialProviderId } from "@/lib/auth";
import { SocialButtons } from "@/components/auth/social-sign-in";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Better Auth returns the provider URL; there is no other way to start the flow. */
const CALLBACK_URL = "/staff-onboard";
const CODE_PATTERN = /^[a-fA-F0-9]{10}$/;

/**
 * Two-step onboarding: authenticate first, then hand over the one-time code.
 * The code is only ever submitted by an already-authenticated request, and the
 * server re-reads the user from its own session — nothing here is trusted with
 * an identity or a role.
 */
export function StaffOnboardForm({ authenticated, email, social, message }: {
  authenticated: boolean;
  email: string;
  social: Record<SocialProviderId, boolean>;
  message: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<"auth" | "code">(authenticated ? "code" : "auth");
  const [existingAccount, setExistingAccount] = useState(false);
  const [name, setName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function authenticate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = existingAccount
        ? await authClient.signIn.email({ email: formEmail.trim(), password })
        : await authClient.signUp.email({ name: name.trim(), email: formEmail.trim(), password });
      if (result.error) throw new Error(result.error.message || "Could not sign in.");
      setStep("code");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function socialSignIn(provider: SocialProviderId) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL: CALLBACK_URL,
        errorCallbackURL: CALLBACK_URL,
      });
      if (result.error) throw new Error(result.error.message || "Could not start social sign-in.");
      if (!result.data?.url) throw new Error("That provider did not return a sign-in link.");
      window.location.assign(result.data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sign in.");
      setBusy(false);
    }
  }

  async function submitCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/waiter/onboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not validate invite.");
      router.replace("/waiter");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not complete onboarding.");
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error(result.error.message || "Could not sign out.");
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sign out.");
      setBusy(false);
    }
  }

  const stepIndex = step === "code" ? 2 : 1;

  return (
    <main className="bg-gradient-cream flex min-h-svh items-center justify-center p-4">
      <section className="w-full max-w-sm space-y-5 rounded-3xl border bg-card p-6 shadow-lg">
        <div>
          <h1 className="text-xl font-extrabold">Staff onboarding</h1>
          <p className="mt-1 text-sm text-muted-foreground">Use the one-time code from your manager. Codes expire in four hours.</p>
        </div>
        <ul className="steps w-full">
          <li className={`step ${stepIndex >= 1 ? "step-primary" : ""}`}>Sign in</li>
          <li className={`step ${stepIndex >= 2 ? "step-primary" : ""}`}>Enter code</li>
        </ul>
        {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

        {step === "auth" ? (
          <>
            <form onSubmit={authenticate} className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold">{existingAccount ? "Sign in" : "Create your account"}</h2>
                <button type="button" onClick={() => setExistingAccount((value) => !value)}
                  className="text-xs font-semibold text-muted-foreground underline">
                  {existingAccount ? "I need to create an account" : "I already have an account"}
                </button>
              </div>
              {!existingAccount && (
                <div className="space-y-2">
                  <Label htmlFor="name">Full name</Label>
                  <Input id="name" name="name" autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" autoComplete="username" required value={formEmail} onChange={(event) => setFormEmail(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">{existingAccount ? "Password" : "Create password"}</Label>
                <Input id="password" name="password" type="password" autoComplete={existingAccount ? "current-password" : "new-password"} required value={password} onChange={(event) => setPassword(event.target.value)} />
              </div>
              <Button type="submit" disabled={busy || password.length < 8} className="w-full">
                {busy ? "Signing in…" : existingAccount ? "Sign in" : "Create account"}
              </Button>
            </form>
            <div className="divider text-xs text-muted-foreground">or continue with</div>
            <SocialButtons social={social} busy={busy} onSelect={(provider) => void socialSignIn(provider)} />
          </>
        ) : (
          <form onSubmit={submitCode} className="space-y-4">
            <h2 className="font-semibold">Enter your onboarding code</h2>
            <p className="text-sm text-muted-foreground">Signed in as {email || formEmail}.</p>
            <div className="space-y-2">
              <Label htmlFor="code">One-time code</Label>
              <Input id="code" name="code" autoComplete="one-time-code" placeholder="10 characters" required
                value={code} onChange={(event) => setCode(event.target.value)} />
            </div>
            <Button type="submit" disabled={busy || !CODE_PATTERN.test(code)} className="w-full">
              {busy ? "Linking…" : "Link account and continue"}
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => void signOut()} className="w-full">
              Use a different account
            </Button>
          </form>
        )}

        <Link href="/signin?choice=staff" className="block text-center text-sm font-semibold text-ros-accent">Back to staff sign in</Link>
      </section>
    </main>
  );
}
