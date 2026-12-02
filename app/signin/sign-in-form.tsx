"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, Users } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import type { SocialProviderId } from "@/lib/auth";
import { SocialButtons } from "@/components/auth/social-sign-in";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SignInForm({ choice, social, needsOnboarding = false, authenticated = false, message }: {
  choice?: "admin" | "staff";
  social: Record<SocialProviderId, boolean>;
  needsOnboarding?: boolean;
  authenticated?: boolean;
  message: string;
}) {
  // Where Better Auth sends the browser back to after an OAuth round-trip.
  // Keeping `choice` in the URL means a social sign-in started from the Staff
  // section lands back on the Staff section (role redirects still win for
  // admin/manager/waiter accounts).
  const callbackUrl = choice ? `/signin?choice=${choice}` : "/signin";
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    setBusy(true);
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error(result.error.message || "Could not sign out.");
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sign out.");
      setBusy(false);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const values = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signIn.email({
        email: String(values.get("email")).trim(),
        password: String(values.get("password")),
      });
      if (result.error) throw new Error(result.error.message || "Could not sign in.");
      window.location.replace(`/signin?choice=${choice}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sign in.");
      setBusy(false);
    }
  }

  /** Official Better Auth social flow: it returns the provider URL to open. */
  async function socialSignIn(provider: SocialProviderId) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL: callbackUrl,
        errorCallbackURL: callbackUrl,
      });
      if (result.error) throw new Error(result.error.message || "Could not start social sign-in.");
      if (!result.data?.url) throw new Error("That provider did not return a sign-in link.");
      window.location.assign(result.data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sign in.");
      setBusy(false);
    }
  }

  return (
    <main className="bg-gradient-cream flex min-h-svh items-center justify-center p-4">
      <section className="w-full max-w-sm space-y-5 rounded-3xl border bg-card p-6 shadow-lg">
        <h1 className="text-xl font-extrabold">Sign in</h1>
        <nav aria-label="Sign-in choices" className="grid grid-cols-2 gap-3">
          {([["admin", "Admin", ShieldCheck], ["staff", "Staff", Users]] as const).map(([value, label, Icon]) => (
            <Link key={value} href={`/signin?choice=${value}`} aria-current={choice === value ? "page" : undefined}
              className={`btn btn-lg h-16 rounded-xl ${choice === value ? "bg-ros-accent text-white" : "bg-background"}`}>
              <Icon className="size-5" />{label}
            </Link>
          ))}
        </nav>
        {message && <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">{message}</p>
          <div className="flex flex-wrap gap-2">
            {/* Only meaningful when a session exists — an OAuth error can be
                shown to a visitor who is not signed in at all. */}
            {authenticated && (
              <Button variant="outline" disabled={busy} onClick={() => void signOut()}>Sign out</Button>
            )}
            {/* The staff choice offers this right below, so only show it when no staff section is visible. */}
            {needsOnboarding && choice !== "staff" && (
              <Button variant="outline" disabled={busy} onClick={() => router.push("/staff-onboard")}>Enter an onboarding code</Button>
            )}
          </div>
        </div>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {choice === "staff" && (
          <nav aria-label="Staff options" className="grid grid-cols-2 gap-3">
            <Link href="/signin?choice=staff" aria-current="page" className="btn bg-ros-accent text-white">Sign in</Link>
            <Link href="/staff-onboard" className="btn bg-background">I have an onboarding code</Link>
          </nav>
        )}
        {choice && (
          <form key={choice} onSubmit={submit} className="space-y-4">
            <h2 className="font-semibold">{choice === "admin" ? "Admin" : "Staff"} sign in</h2>
            <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" autoComplete="username" required /></div>
            <div className="space-y-2"><Label htmlFor="password">Password</Label><Input id="password" name="password" type="password" autoComplete="current-password" required /></div>
            <Button type="submit" disabled={busy} className="w-full">{busy ? "Signing in…" : "Sign in"}</Button>
            {choice === "staff" && <Link href="/staff-onboard" className="block text-center text-sm font-semibold text-ros-accent">Set up your account with an invite code</Link>}
          </form>
        )}
        <div className="divider text-xs text-muted-foreground">or continue with</div>
        <SocialButtons social={social} busy={busy} onSelect={(provider) => void socialSignIn(provider)} />
        <Link href="/" className="block text-center text-sm text-muted-foreground">Back to the restaurant menu</Link>
      </section>
    </main>
  );
}
