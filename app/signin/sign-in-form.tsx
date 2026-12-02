"use client";

import { useState } from "react";
import Link from "next/link";
import { Lock, Mail, ShieldCheck, Users } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import type { SocialProviderId } from "@/lib/auth";
import { SocialButtons } from "@/components/auth/social-sign-in";
import { Button } from "@/components/ui/button";
import { AuthCard, AuthField, AuthHeading, authAction, authLink, authTab, authTabs } from "@/components/auth/auth-card";
import { AuthNavigation } from "@/components/auth/auth-navigation";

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
  const selectedRole = choice ?? "staff";
  const callbackUrl = "/signin?choice=" + selectedRole;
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
      window.location.replace(callbackUrl);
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
    <AuthCard>
      <AuthNavigation creating={false} signInHref={callbackUrl} />
      <AuthHeading title="Welcome" accent="back" detail="Sign in to your restaurant workspace." />

      <div className="space-y-2">
        <p id="sign-in-role" className="text-sm font-semibold text-stone-300">Account role</p>
        <nav aria-labelledby="sign-in-role" className={authTabs}>
          {([["admin", "Admin", ShieldCheck], ["staff", "Staff", Users]] as const).map(([value, label, Icon]) => (
            <Link key={value} href={"/signin?choice=" + value} className={authTab}
              aria-current={selectedRole === value ? "page" : undefined}>
              <Icon aria-hidden="true" className="size-4" />{label}
            </Link>
          ))}
        </nav>
      </div>

      {message && (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-[#ffb7a8]">{message}</p>
          {authenticated && (
            <Button variant="outline" disabled={busy} className="border-white/20 bg-white/5 text-white hover:bg-white/15 hover:text-white" onClick={() => void signOut()}>
              Sign out
            </Button>
          )}
        </div>
      )}
      {error && <p role="alert" className="text-sm text-[#ffb7a8]">{error}</p>}

      <SocialButtons social={social} busy={busy} onSelect={(provider) => void socialSignIn(provider)} appearance="auth-card" />
      {(social.google || social.apple) && (
        <p className="flex items-center gap-3 text-xs font-semibold text-stone-300 before:h-px before:flex-1 before:bg-white/15 after:h-px after:flex-1 after:bg-white/15">
          or continue with email
        </p>
      )}
      <form onSubmit={submit} className="space-y-4">
        <AuthField label="Email address" icon={Mail} name="email" type="email" placeholder="you@example.com" autoComplete="username" required />
        <AuthField label="Password" icon={Lock} name="password" type="password" autoComplete="current-password" required />
        <button type="submit" disabled={busy} className={authAction}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>

      <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-white/15 pt-4 text-sm">
        {(selectedRole === "staff" || needsOnboarding) && <Link href="/staff-onboard" className={authLink}>I have an onboarding code</Link>}
        <Link href="/" className="text-stone-300 hover:text-white hover:underline">Back to the restaurant menu</Link>
      </div>
    </AuthCard>
  );
}
