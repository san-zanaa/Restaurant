"use client";

import { useEffect, useState } from "react";
import type { OrderTable } from "@/components/customer/order-page";

export function ConfirmOrder({ tables, tableError, onConfirmed }: { tables: OrderTable[]; tableError?: string; onConfirmed?: () => Promise<void> }) {
  const [tableId, setTableId] = useState("");
  const [code, setCode] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [formMessage, setFormMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (formMessage?.type !== "success") return;
    const timeout = window.setTimeout(() => setFormMessage(null), 4000);
    return () => window.clearTimeout(timeout);
  }, [formMessage]);

  const confirmOrder = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormMessage(null);
    if (!tableId || !/^\d{6}$/.test(code)) {
      setFormMessage({ type: "error", text: "Select a table and enter the six-digit confirmation code." });
      return;
    }
    setConfirming(true);
    try {
      const response = await fetch("/api/waiter/orders/confirm", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tableId, code }),
      });
      const data = await response.json();
      if (!response.ok) {
        setFormMessage({ type: "error", text: data.error || "Code not accepted. Check the table and try again." });
        return;
      }
      setFormMessage({ type: "success", text: `Table ${data.order.tableNumber} confirmed and sent to the manager.` });
      setTableId("");
      setCode("");
      await onConfirmed?.();
    } catch {
      setFormMessage({ type: "error", text: "Could not confirm the order. Try again." });
    } finally {
      setConfirming(false);
    }
  };

  return <section className="rounded-3xl border border-border/70 bg-card p-4 shadow-sm">
      <h2 className="text-base font-bold">Confirm an order</h2>
      <p className="mt-1 text-xs text-muted-foreground">Match the customer&apos;s code with their table.</p>
      <form onSubmit={confirmOrder} className="mt-4 space-y-3">
        <label className="block space-y-1 text-sm font-medium">Table
          <select value={tableId} onChange={(event) => setTableId(event.target.value)} className="w-full rounded-xl border bg-background px-3 py-2.5">
            <option value="">Select a table</option>{tables.map((table) => <option key={table.id} value={table.id}>{table.name || `Table ${table.number}`}</option>)}
          </select>
        </label>
        <label className="block space-y-1 text-sm font-medium">Customer confirmation code
          <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" className="w-full rounded-xl border bg-background px-3 py-2.5 tracking-[0.3em]" />
        </label>
        {tableError && <p role="alert" className="rounded-xl bg-red-100 p-3 text-sm text-red-800">{tableError}</p>}
        {formMessage && <p role="alert" className={`rounded-xl p-3 text-sm ${formMessage.type === "success" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>{formMessage.text}</p>}
        <button disabled={confirming || !tables.length} className="w-full rounded-xl bg-ros-accent px-4 py-3 font-bold text-white disabled:opacity-50">{confirming ? "Confirming…" : "Confirm order"}</button>
      </form>
    </section>;
}
