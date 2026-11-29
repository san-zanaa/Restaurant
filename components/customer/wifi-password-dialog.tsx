"use client";

import { useEffect } from "react";
import { Copy, X } from "lucide-react";
import { useToast } from "@/components/customer/toast-provider";

export function WifiPasswordDialog({
  open,
  onClose,
  ssid,
  password,
}: {
  open: boolean;
  onClose: () => void;
  ssid: string;
  password: string;
}) {
  const { toast } = useToast();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      toast("Password copied", "success");
    } catch {
      toast("Could not copy", "error");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-background p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold">Wi-Fi Password</h3>
          <button onClick={onClose} className="rounded-full p-1 hover:bg-muted">
            <X className="size-4" />
          </button>
        </div>
        <div className="space-y-3">
          <div>
            <p className="text-xs text-muted-foreground">Network</p>
            <p className="font-medium">{ssid}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Password</p>
            <p className="font-mono text-lg font-bold">{password}</p>
          </div>
          <button
            onClick={copy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-medium text-primary-foreground"
          >
            <Copy className="size-4" /> Copy Password
          </button>
        </div>
      </div>
    </div>
  );
}