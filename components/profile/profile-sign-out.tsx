"use client";

import { useState, type ReactNode } from "react";
import { LogOut } from "lucide-react";
import { ActionNotice } from "@/components/ui/action-notice";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { authClient } from "@/lib/auth-client";

export function ProfileSignOut({ area, iconOnly = false, renderEntry }: {
  area: "admin" | "manager" | "waiter";
  iconOnly?: boolean;
  renderEntry?: (openConfirmation: () => void) => ReactNode;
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
      {renderEntry ? renderEntry(() => {
        setError("");
        setOpen(true);
      }) : <AlertDialogTrigger render={
        <Button type="button" variant={iconOnly ? "ghost" : "destructive"} size={iconOnly ? "icon" : "default"}
          className={iconOnly ? "size-11 rounded-xl" : "min-h-11 rounded-xl"}
          aria-label="Sign out" title={iconOnly ? "Sign out" : undefined} />
      }>
        <LogOut aria-hidden="true" />{!iconOnly && "Sign out"}
      </AlertDialogTrigger>}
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
