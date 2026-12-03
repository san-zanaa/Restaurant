"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ActionNotice({ message, onDismiss, error = false }: { message: string; onDismiss: () => void; error?: boolean }) {
  if (!message) return null;

  return (
    <div className={`flex items-center justify-between gap-3 rounded-xl p-3 text-sm ${error ? "bg-destructive/10 text-destructive" : "bg-emerald-50 text-emerald-900 dark:bg-emerald-300/10 dark:text-emerald-100"}`}>
      <p role={error ? "alert" : "status"} className="min-w-0 wrap-anywhere">{message}</p>
      <Button type="button" variant="ghost" size="icon-sm" className="shrink-0" aria-label="Dismiss notification" onClick={onDismiss}>
        <X aria-hidden="true" className="size-4" />
      </Button>
    </div>
  );
}
