"use client";

import { Copy } from "lucide-react";
import { useToast } from "@/components/customer/toast-provider";

export function ConfirmationCodeCard({ code }: { code: string }) {
  const { toast } = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast("Confirmation code copied", "success");
    } catch {
      toast("Could not copy", "error");
    }
  };
  return (
    <div className="rounded-2xl border bg-card p-5 text-center shadow-sm">
      <p className="text-xs text-muted-foreground">Confirmation Code</p>
      <p className="my-2 text-3xl font-bold tracking-widest">{code}</p>
      <button
        onClick={copy}
        className="mx-auto flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium hover:bg-muted"
      >
        <Copy className="size-4" /> Copy Code
      </button>
      <p className="mt-3 text-xs text-muted-foreground">Please tell this confirmation code to a staff member.</p>
    </div>
  );
}