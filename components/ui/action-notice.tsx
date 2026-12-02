"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ActionNotice({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  if (!message) return null;

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 dark:bg-emerald-300/10 dark:text-emerald-100">
      <p role="status" className="min-w-0 wrap-anywhere">{message}</p>
      <Button type="button" variant="ghost" size="icon-sm" className="shrink-0" aria-label="Dismiss notification" onClick={onDismiss}>
        <X aria-hidden="true" className="size-4" />
      </Button>
    </div>
  );
}
