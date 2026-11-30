"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, Check, ClipboardList, LoaderCircle, RefreshCw } from "lucide-react";
import { useToast } from "@/components/customer/toast-provider";

type Call = { _id: string; tableNumber: string; createdAt: string };
type TaskOrder = { _id: string; tableNumber: string; items: { name: string; quantity: number; note?: string }[]; total: number; createdAt: string };
type Table = { id: string; number: string; name: string };

export default function WaiterTasksPage() {
  const [calls, setCalls] = useState<Call[]>([]);
  const [orders, setOrders] = useState<TaskOrder[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [tableId, setTableId] = useState("");
  const [code, setCode] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [formMessage, setFormMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const { toast } = useToast();

  const refresh = useCallback(async () => {
    try {
      const [callsResponse, ordersResponse] = await Promise.all([
        fetch("/api/service-requests", { cache: "no-store" }),
        fetch("/api/waiter/orders", { cache: "no-store" }),
      ]);
      if (!callsResponse.ok || !ordersResponse.ok) throw new Error("Could not refresh tasks");
      const [callsData, ordersData] = await Promise.all([callsResponse.json(), ordersResponse.json()]);
      setCalls(callsData.requests ?? []);
      setOrders(ordersData.orders ?? []);
      setLoadError("");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not load tasks");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void refresh(), 0);
    const interval = window.setInterval(() => void refresh(), 5000);
    fetch("/api/waiter/tables", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load tables");
        const data = await response.json();
        setTables(data.tables ?? []);
      })
      .catch(() => setFormMessage({ type: "error", text: "Could not load the active table list." }));
    return () => { window.clearTimeout(initialLoad); window.clearInterval(interval); };
  }, [refresh]);

  useEffect(() => {
    if (formMessage?.type !== "success") return;
    const timeout = window.setTimeout(() => setFormMessage(null), 4000);
    return () => window.clearTimeout(timeout);
  }, [formMessage]);

  const completeCall = async (call: Call) => {
    const response = await fetch("/api/service-requests", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: call._id }),
    });
    const data = await response.json();
    if (!response.ok) { toast(data.error || "Could not complete call", "error"); return; }
    setCalls((current) => current.filter((item) => item._id !== call._id));
    toast(`Table ${call.tableNumber} call completed`, "success");
  };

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
      await refresh();
    } catch {
      setFormMessage({ type: "error", text: "Could not confirm the order. Try again." });
    } finally {
      setConfirming(false);
    }
  };

  return <div className="space-y-6 pb-4">
    <div className="flex items-center justify-between gap-3">
      <div><p className="text-xs font-bold tracking-widest text-ros-accent uppercase">Waiter workspace</p><h1 className="text-2xl font-extrabold">Tasks</h1></div>
      <button onClick={() => void refresh()} className="flex size-10 items-center justify-center rounded-full border bg-card" aria-label="Refresh tasks"><RefreshCw className="size-4" /></button>
    </div>

    {loadError && <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{loadError}</div>}

    <section className="space-y-3">
      <SectionHeading icon={<Bell className="size-4" />} title="Calls" count={calls.length} />
      {loading ? <Loading /> : calls.length === 0 ? <Empty text="No open calls from customers." /> : calls.map((call) => <article key={call._id} className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div><p className="font-bold">Table {call.tableNumber}</p><p className="mt-1 text-xs text-muted-foreground">Called {timeAgo(call.createdAt)}</p></div>
          <button onClick={() => void completeCall(call)} className="flex items-center gap-1.5 rounded-xl bg-ros-accent px-3 py-2 text-xs font-bold text-white"><Check className="size-3.5" /> Done</button>
        </div>
      </article>)}
    </section>

    <section className="space-y-3">
      <SectionHeading icon={<ClipboardList className="size-4" />} title="Waiting for Confirmation" count={orders.length} />
      {loading ? <Loading /> : orders.length === 0 ? <Empty text="No orders are waiting for confirmation." /> : orders.map((order) => <article key={order._id} className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3"><div><p className="font-bold">Table {order.tableNumber}</p><p className="text-xs text-muted-foreground">Order #{order._id.slice(-6).toUpperCase()} · {timeAgo(order.createdAt)}</p></div><p className="shrink-0 font-extrabold text-ros-accent">৳{Number(order.total).toFixed(2)}</p></div>
        <ul className="mt-3 space-y-2 border-t border-dashed pt-3 text-sm">
          {order.items.map((item, index) => <li key={`${item.name}-${index}`} className="flex items-start justify-between gap-3"><span><span className="font-medium">{item.name}</span>{item.note && <span className="mt-0.5 block text-xs italic text-muted-foreground">Note: {item.note}</span>}</span><span className="shrink-0 text-muted-foreground">× {item.quantity}</span></li>)}
        </ul>
      </article>)}
    </section>

    <section className="rounded-3xl border border-border/70 bg-card p-4 shadow-sm">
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
        {formMessage && <p role="alert" className={`rounded-xl p-3 text-sm ${formMessage.type === "success" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>{formMessage.text}</p>}
        <button disabled={confirming || !tables.length} className="w-full rounded-xl bg-ros-accent px-4 py-3 font-bold text-white disabled:opacity-50">{confirming ? "Confirming…" : "Confirm order"}</button>
      </form>
    </section>
  </div>;
}

function SectionHeading({ icon, title, count }: { icon: React.ReactNode; title: string; count: number }) {
  return <div className="flex items-center gap-2"><span className="text-ros-accent">{icon}</span><h2 className="flex-1 font-bold">{title}</h2><span className="rounded-full bg-ros-accent/10 px-2 py-0.5 text-xs font-bold text-ros-accent">{count}</span></div>;
}

function Empty({ text }: { text: string }) { return <p className="rounded-2xl border border-dashed bg-card/60 p-5 text-center text-sm text-muted-foreground">{text}</p>; }
function Loading() { return <div className="flex justify-center rounded-2xl border bg-card p-5 text-muted-foreground"><LoaderCircle className="size-5 animate-spin" /></div>; }
function timeAgo(value: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (!Number.isFinite(seconds)) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  return `${Math.floor(seconds / 3600)}h ago`;
}
