"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function QuantityControl({
  value,
  onDecrement,
  onIncrement,
  incrementDisabled = false,
  size = "sm",
}: {
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
  incrementDisabled?: boolean;
  size?: "sm" | "md";
}) {
  return (
    <div className={cn("flex items-center gap-1 rounded-full border bg-background", size === "sm" ? "px-1 py-0.5" : "px-2 py-1")}>
      <button onClick={onDecrement} className="flex size-6 items-center justify-center rounded-full hover:bg-muted">
        <Minus className="size-3.5" />
      </button>
      <span className={cn("min-w-6 text-center font-semibold", size === "sm" ? "text-xs" : "text-sm")}>{value}</span>
      <button onClick={onIncrement} disabled={incrementDisabled} aria-label="Increase quantity" className="flex size-6 items-center justify-center rounded-full hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40">
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}
