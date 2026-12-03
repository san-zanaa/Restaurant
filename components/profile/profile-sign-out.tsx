"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { ActionNotice } from "@/components/ui/action-notice";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { authClient } from "@/lib/auth-client";

export function ProfileSignOut({ area }: {
  area: "admin" | "manager" | "waiter";
}) {
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setError("");
    try {
      const { error } = await authClient.signOut();
      if (error) throw new Error(error.message || "Could not sign out.");
      // Discard the console's in-memory state and router cache.
      window.location.replace("/signin");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not sign out.");
      setSigningOut(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={nextOpen => {
      if (signingOut) return;
      if (nextOpen) setError("");
      setOpen(nextOpen);
    }}>
      <AlertDialogTrigger render={<Button type="button" variant="destructive" className="min-h-11 rounded-xl" />}>
        <LogOut aria-hidden="true" /> Sign out
      </AlertDialogTrigger>
      <AlertDialogContent size="sm">
        <AlertDialogTitle>{area === "admin" ? "Sign out of the admin console?" : "Sign out?"}</AlertDialogTitle>
        <ActionNotice message={error} error onDismiss={() => setError("")} />
        <AlertDialogFooter>
          <AlertDialogCancel className="min-h-11 rounded-xl" disabled={signingOut}>Cancel</AlertDialogCancel>
          <AlertDialogAction type="button" variant="destructive" className="min-h-11 rounded-xl" disabled={signingOut} onClick={() => void signOut()}>
            {signingOut ? "Signing out…" : "Sign out"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
