"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Lock, Mail, UserRound } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import type { SocialProviderId } from "@/lib/auth";
import { SocialButtons } from "@/components/auth/social-sign-in";
import { Button } from "@/components/ui/button";
import { AuthCard, AuthField, AuthHeading, authAction, authLink } from "@/components/auth/auth-card";
import { AuthNavigation } from "@/components/auth/auth-navigation";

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

  return (
    <AuthCard>
      <AuthNavigation creating />
      {step === "auth"
        ? <AuthHeading title="Join your" accent="team" detail={existingAccount
          ? "Sign in to redeem the one-time code from your manager."
          : "Create a staff account to redeem the one-time code from your manager."} />
        : <AuthHeading title="Link your" accent="account" detail="Enter the one-time code from your manager. Codes expire in four hours." />}
      {message && <p role="alert" className="text-sm text-[#ffb7a8]">{message}</p>}
      {error && <p role="alert" className="text-sm text-[#ffb7a8]">{error}</p>}

      {step === "auth" ? (
        <>
          <SocialButtons social={social} busy={busy} onSelect={(provider) => void socialSignIn(provider)} appearance="auth-card" />
          {(social.google || social.apple) && (
            <p className="flex items-center gap-3 text-xs font-semibold text-stone-300 before:h-px before:flex-1 before:bg-white/15 after:h-px after:flex-1 after:bg-white/15">
              or continue with email
            </p>
          )}
          <form onSubmit={authenticate} className="space-y-4">
            {!existingAccount && (
              <AuthField label="Full name" icon={UserRound} name="name" autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} />
            )}
            <AuthField label="Email address" icon={Mail} name="email" type="email" autoComplete="username" placeholder="you@example.com" required value={formEmail} onChange={(event) => setFormEmail(event.target.value)} />
            <AuthField key={String(existingAccount)} label={existingAccount ? "Password" : "Create password"} icon={Lock} name="password" type="password"
              autoComplete={existingAccount ? "current-password" : "new-password"} required value={password} onChange={(event) => setPassword(event.target.value)} />
            <button type="submit" disabled={busy || password.length < 8} className={authAction}>
              {busy ? "Please wait…" : existingAccount ? "Sign in and continue" : "Create account"}
            </button>
          </form>
          <div className="border-t border-white/15 pt-4 text-center text-sm">
            <button type="button" disabled={busy} className={authLink + " cursor-pointer"} onClick={() => { setExistingAccount(!existingAccount); setError(""); }}>
              {existingAccount ? "I need to create an account" : "I already have an account"}
            </button>
          </div>
        </>
      ) : (
        <form onSubmit={submitCode} className="space-y-4">
          <p className="break-all text-sm text-stone-300">Signed in as {email || formEmail}.</p>
          <AuthField label="One-time code" icon={KeyRound} name="code" autoComplete="one-time-code" placeholder="10 characters" required
            value={code} onChange={(event) => setCode(event.target.value)} />
          <button type="submit" disabled={busy || !CODE_PATTERN.test(code)} className={authAction}>
            {busy ? "Linking…" : "Link account and continue"}
          </button>
          <Button type="button" variant="outline" disabled={busy} onClick={() => void signOut()}
            className="w-full border-white/20 bg-white/5 text-white hover:bg-white/15 hover:text-white">
            Use a different account
          </Button>
        </form>
      )}

      <Link href="/" className="block text-center text-sm text-stone-300 hover:text-white hover:underline">Back to the restaurant menu</Link>
    </AuthCard>
  );
}
