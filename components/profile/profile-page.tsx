"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { ExternalLink } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { ActionNotice } from "@/components/ui/action-notice";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ProfileSignOut } from "./profile-sign-out";
import { RESTAURANT_TIME_ZONE } from "@/lib/restaurant-time";

export function ProfilePage({ area, name: initialName, email, role, providers, activity }: {
  area: "admin" | "manager" | "waiter";
  name: string;
  email: string;
  role: string;
  providers: string[];
  activity?: { lastLoginAt?: string; confirmedToday?: number };
}) {
  const [name, setName] = useState(initialName);
  const { theme, setTheme } = useTheme();
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase() || role[0];

  return (
    <section aria-label="Profile" className="mx-auto w-full max-w-2xl space-y-4">
      {area === "waiter" && <h1 className="text-xl font-bold">Profile</h1>}
      <Card className="rounded-2xl">
        <CardContent className="flex items-center gap-4">
          <Avatar className="size-16 shrink-0" aria-hidden="true">
            <AvatarFallback className="bg-ros-accent/10 text-xl font-bold text-ros-accent">{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h2 className="wrap-anywhere font-semibold">{name}</h2>
            <p className="wrap-anywhere text-sm text-muted-foreground">{email}</p>
          </div>
          <Badge variant="secondary" className="ml-auto bg-ros-accent/10 text-ros-accent">{role}</Badge>
        </CardContent>
      </Card>
      <Card className="rounded-2xl">
        <CardHeader><CardTitle>Account</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <ProfileForm name={name} onNameChange={setName} />
          <label className="block space-y-1.5 text-sm font-medium">
            <span>Email</span>
            <Input type="email" value={email} readOnly className="min-h-11" />
          </label>
        </CardContent>
      </Card>
      <Card className="rounded-2xl">
        <CardHeader><CardTitle>Security</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {providers.includes("credential") ? <ProfileForm /> : <div className="space-y-1 text-sm text-muted-foreground">
            {providers.includes("google") && <p>Signed in with Google</p>}
            {providers.includes("apple") && <p>Signed in with Apple</p>}
            {!providers.some(provider => provider === "google" || provider === "apple") && <p>This account has no password credential.</p>}
          </div>}
          <RevokeSessions />
        </CardContent>
      </Card>
      <Card className="rounded-2xl">
        <CardHeader><CardTitle>Appearance</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {(["Light", "Dark", "System"] as const).map(label => {
            const value = label.toLowerCase();
            const selected = (theme ?? "system") === value;
            return <Button key={value} type="button" variant="outline" aria-pressed={selected}
              className="min-h-11 rounded-xl aria-pressed:border-ros-accent aria-pressed:text-ros-accent"
              onClick={() => setTheme(value)}>{label}</Button>;
          })}
        </CardContent>
      </Card>
      {area !== "admin" && activity && (activity.lastLoginAt || activity.confirmedToday !== undefined) && (
        <Card className="rounded-2xl">
          <CardHeader><CardTitle>Activity</CardTitle></CardHeader>
          <CardContent>
            <dl className="space-y-2 text-sm">
              {activity.lastLoginAt && <div className="flex flex-wrap justify-between gap-x-3">
                <dt className="text-muted-foreground">Last login</dt>
                <dd><time dateTime={activity.lastLoginAt}>{new Intl.DateTimeFormat("en-BD", {
                  dateStyle: "medium", timeStyle: "short", timeZone: RESTAURANT_TIME_ZONE,
                }).format(new Date(activity.lastLoginAt))}</time></dd>
              </div>}
              {activity.confirmedToday !== undefined && <div className="flex flex-wrap justify-between gap-x-3">
                <dt className="text-muted-foreground">Orders confirmed today</dt>
                <dd>{activity.confirmedToday}</dd>
              </div>}
            </dl>
          </CardContent>
        </Card>
      )}
      <div className="flex flex-wrap justify-between gap-3">
        <Link href="/" className={buttonVariants({ variant: "outline", className: "min-h-11 rounded-xl" })}>
          <ExternalLink aria-hidden="true" /> Customer menu
        </Link>
        <ProfileSignOut area={area} />
      </div>
    </section>
  );
}

function ProfileForm({ name, onNameChange }: { name?: string; onNameChange?: (name: string) => void }) {
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ message: string; error?: boolean } | null>(null);
  const editName = name !== undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setSaving(true);
    setNotice(null);

    try {
      if (editName) {
        const nextName = String(values.get("name")).trim();
        if (!nextName) throw new Error("Enter your name.");
        const { error } = await authClient.updateUser({ name: nextName });
        if (error) throw new Error(error.message || "Could not update your name.");
        onNameChange?.(nextName);
        setNotice({ message: "Name updated." });
      } else {
        const newPassword = String(values.get("newPassword"));
        if (newPassword.length < 8 || newPassword.length > 128) {
          throw new Error("Use a password between 8 and 128 characters.");
        }
        if (newPassword !== values.get("confirmPassword")) throw new Error("The new passwords do not match.");
        const { error } = await authClient.changePassword({
          currentPassword: String(values.get("currentPassword")),
          newPassword,
        });
        if (error) throw new Error(error.message || "Could not change your password.");
        form.reset();
        setNotice({ message: "Password changed." });
      }
    } catch (error) {
      setNotice({ message: error instanceof Error ? error.message : "Could not save your changes.", error: true });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {editName ? (
        <label className="block space-y-1.5 text-sm font-medium">
          <span>Name</span>
          <Input key={name} name="name" autoComplete="name" defaultValue={name} className="min-h-11" required />
        </label>
      ) : (
        <>
          <PasswordField name="currentPassword" label="Current password" autoComplete="current-password" />
          <PasswordField name="newPassword" label="New password" autoComplete="new-password" />
          <PasswordField name="confirmPassword" label="Confirm new password" autoComplete="new-password" />
        </>
      )}
      {notice && <ActionNotice {...notice} onDismiss={() => setNotice(null)} />}
      <Button type="submit" className="min-h-11 rounded-xl" disabled={saving}>
        {saving ? "Saving…" : editName ? "Save" : "Change password"}
      </Button>
    </form>
  );
}

function RevokeSessions() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function revoke() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { error } = await authClient.revokeOtherSessions();
      if (error) throw new Error(error.message || "Could not sign out of other devices.");
      setMessage("Signed out of other devices.");
      setOpen(false);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not sign out of other devices.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 border-t pt-4">
      <ActionNotice message={message} onDismiss={() => setMessage("")} />
      <AlertDialog open={open} onOpenChange={nextOpen => {
        if (busy) return;
        if (nextOpen) {
          setError("");
          setMessage("");
        }
        setOpen(nextOpen);
      }}>
        <AlertDialogTrigger render={<Button type="button" variant="outline" className="min-h-11 rounded-xl" />}>
          Sign out of other devices
        </AlertDialogTrigger>
        <AlertDialogContent size="sm">
          <AlertDialogTitle>Sign out of other devices?</AlertDialogTitle>
          <AlertDialogDescription>You’ll stay signed in on this device.</AlertDialogDescription>
          <ActionNotice message={error} error onDismiss={() => setError("")} />
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11" disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction type="button" className="min-h-11" disabled={busy} onClick={() => void revoke()}>
              {busy ? "Signing out…" : "Sign out"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function PasswordField({ name, label, autoComplete }: { name: string; label: string; autoComplete: string }) {
  return (
    <label className="block space-y-1.5 text-sm font-medium">
      <span>{label}</span>
      <Input type="password" name={name} autoComplete={autoComplete} className="min-h-11" required />
    </label>
  );
}
