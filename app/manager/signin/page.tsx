"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, BriefcaseBusiness } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ManagerSignInPage() {
  const router = useRouter();
  const session = authClient.useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const sessionRole = (session.data?.user as { role?: string } | undefined)?.role;
  const signedInAsManager = sessionRole === "manager" || sessionRole === "admin";
  const signedInWithoutAccess = Boolean(session.data?.user) && !signedInAsManager;

  useEffect(() => {
    if (signedInAsManager) {
      router.replace("/manager");
      router.refresh();
    }
  }, [signedInAsManager, router]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const result = await authClient.signIn.email({ email, password });
    if (result.error) {
      setBusy(false);
      setError(result.error.message || "Could not sign in");
      return;
    }
    router.replace("/manager");
    router.refresh();
  };

  const signOut = async () => {
    setBusy(true);
    await authClient.signOut();
    setBusy(false);
    router.refresh();
  };

  return (
    <main className="bg-gradient-cream flex min-h-svh items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-sm">
        <Card className="border-border/70 shadow-xl">
          <CardHeader className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl border border-border/60 bg-background">
                <Image src="/assets/Chef Hat Cutlery Emblem.png" alt="Restaurant logo" width={56} height={28} className="h-7 w-auto" />
              </span>
              <div className="min-w-0">
                <CardTitle className="text-xl">Manager console</CardTitle>
                <CardDescription>RestaurantOS management</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {signedInAsManager ? (
              <p className="text-sm text-muted-foreground">Opening the dashboard…</p>
            ) : signedInWithoutAccess ? (
              <div className="space-y-4">
                <div role="alert" className="rounded-xl border border-amber-400/40 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-300/10 dark:text-amber-100">
                  <p className="font-semibold">This account is not a manager.</p>
                  <p className="mt-1">Ask an administrator to grant your account the manager role, or sign in with a manager account.</p>
                </div>
                <Button variant="outline" className="w-full" onClick={() => void signOut()} disabled={busy}>
                  Sign out
                </Button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="manager-email">Email</Label>
                  <Input id="manager-email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="manager-password">Password</Label>
                  <Input id="manager-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
                </div>
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? <Loader2 className="animate-spin" /> : <BriefcaseBusiness />}
                  {busy ? "Signing in…" : "Sign in"}
                </Button>
              </form>
            )}
            <Link href="/" className="mt-5 block text-center text-sm font-semibold text-ros-accent">
              Back to the restaurant menu
            </Link>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
