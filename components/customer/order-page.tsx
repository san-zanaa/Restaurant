"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useCart } from "@/components/customer/cart-context";
import { useToast } from "@/components/customer/toast-provider";
import { CartItem } from "@/components/customer/cart-item";
import { OrderSummary } from "@/components/customer/order-summary";
import { OrderProgressTracker } from "@/components/customer/order-progress-tracker";
import { ConfirmationCodeCard } from "@/components/customer/confirmation-code-card";
import { OrderReceipt } from "@/components/customer/order-receipt";
import { formatPrice } from "@/lib/format";
import { Button } from "@/components/ui/button";


const statusLabel: Record<string, string> = {
  pending_approval: "Pending Approval",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready",
  served: "Served",
  completed: "Completed",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

export type OrderTable = { id: string; number: string; name: string };

type OrderPageProps =
  | { requireTableSelection?: boolean; manager?: never }
  | { requireTableSelection: true; manager: { tables: OrderTable[]; onPlaced: () => void } };

export default function OrderPage({ requireTableSelection = false, manager }: OrderPageProps) {
  const { table, items, subtotal, clear, order, orders, setOrder, submissionId, resetSubmission } = useCart();
  const { toast } = useToast();
  const [charges, setCharges] = useState({ taxRate: 0.08, serviceChargeRate: 0.05, discountRate: 0 });
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "online">("cash");
  const [submitting, setSubmitting] = useState(false);
  const [tableNumber, setTableNumber] = useState(table?.number ?? "");
  const [activeTables, setActiveTables] = useState<OrderTable[]>([]);
  const [selectedTableId, setSelectedTableId] = useState("");
  const submittingRef = useRef(false);
  const tables = manager?.tables ?? activeTables;
  const isManager = Boolean(manager);
  const menuHref = isManager ? "/manager/menu" : table ? `/table/${table.number || table._id}/menu` : "/";

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.charges) setCharges(d.charges);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!requireTableSelection || isManager) return;
    fetch("/api/waiter/tables", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load tables");
        setActiveTables(data.tables ?? []);
      })
      .catch((error) => toast(error instanceof Error ? error.message : "Could not load tables", "error"));
  }, [requireTableSelection, isManager, toast]);

  useEffect(() => {
    if (!order || isManager) return;
    if (["completed", "cancelled", "rejected"].includes(order.status)) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/${order._id}`);
        if (res.ok) {
          const d = await res.json();
          setOrder(d.order);
        }
      } catch {}
    }, 5000);
    return () => clearInterval(interval);
  }, [order, isManager, setOrder]);

  const tax = subtotal * charges.taxRate;
  const serviceCharge = subtotal * charges.serviceChargeRate;
  const discount = subtotal * charges.discountRate;
  const total = subtotal + tax + serviceCharge - discount;

  const submit = async () => {
    if (items.length === 0 || submittingRef.current) return;
    if (!requireTableSelection && !table && !tableNumber.trim()) {
      toast("Enter your table number", "error");
      return;
    }
    if (requireTableSelection && !selectedTableId) {
      toast("Select an active table", "error");
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const selectedTable = tables.find((activeTable) => activeTable.id === selectedTableId);
      let tableId = requireTableSelection ? selectedTableId : table?._id;
      if (!requireTableSelection && !tableId) {
        const tableRes = await fetch(`/api/tables/${encodeURIComponent(tableNumber.trim())}`);
        const tableData = await tableRes.json();
        if (!tableRes.ok) throw new Error(tableData.error || "Table not found");
        tableId = tableData.table._id;
      }
      const res = await fetch(isManager ? "/api/manager/orders" : "/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableId,
          tableNumber: selectedTable?.number ?? table?.number ?? tableNumber.trim(),
          items: items.map((e) => ({ menuItemId: e.menuItem._id, quantity: e.quantity, note: e.note })),
          paymentMethod,
          submissionId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit");
      if (!manager) setOrder(data.order);
      clear();
      resetSubmission();
      if (manager) {
        setSelectedTableId("");
        manager.onPlaced();
      }
      toast(manager ? "Order confirmed" : "Order submitted", "success");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to submit order";
      toast(msg, "error");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (!manager && order && items.length === 0) {
    return (
      <div className="space-y-4 px-4 pt-4 pb-6">
        <div className="rounded-2xl border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Table</p>
              <p className="text-lg font-bold">{order.tableNumber}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Order Number</p>
              <p className="text-lg font-bold">{order._id.slice(-6).toUpperCase()}</p>
            </div>
          </div>
          <div className="mt-3">
            <p className="text-xs text-muted-foreground">Status</p>
            <p className="text-base font-semibold">{statusLabel[order.status] || order.status}</p>
          </div>
        </div>
        <OrderProgressTracker status={order.status} />
        <ConfirmationCodeCard code={order.confirmationCode} />
        <OrderReceipt order={order} />
        <OrderHistory orders={orders.filter((savedOrder) => savedOrder._id !== order._id)} />
      </div>
    );
  }

  return (
    <div className={isManager ? "space-y-4" : "space-y-4 px-4 pt-4 pb-28"}>
      {!isManager && <OrderHistory orders={orders} />}
      <div className="rounded-2xl border bg-card p-4 shadow-sm">
        <p className="text-xs text-muted-foreground">Table Number</p>
        {requireTableSelection ? (
          <select value={selectedTableId} onChange={(event) => setSelectedTableId(event.target.value)} className="mt-1 w-full rounded-xl border bg-background px-3 py-2.5" aria-label="Select table">
            <option value="">Select a table</option>
            {tables.map((activeTable) => <option key={activeTable.id} value={activeTable.id}>{activeTable.name || `Table ${activeTable.number}`}</option>)}
          </select>
        ) : table ? (
          <p className="text-lg font-bold">{table.number}</p>
        ) : (
          <input
            value={tableNumber}
            onChange={(event) => setTableNumber(event.target.value)}
            placeholder="Enter your table number"
            aria-label="Table number"
            className="mt-1 w-full rounded-xl border bg-background px-3 py-2 text-base"
          />
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border bg-card p-8 text-center shadow-sm">
          <p className="text-sm text-muted-foreground">Your cart is empty.</p>
          <Link href={menuHref} className="mt-3 inline-block rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
            Browse Menu
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {items.map((e) => (
              <CartItem key={e.menuItem._id} entry={e} />
            ))}
          </div>
          <Link
            href={menuHref}
            className="block rounded-xl border border-dashed p-3 text-center text-sm font-medium text-primary"
          >
            + Add More Items
          </Link>
          <OrderSummary subtotal={subtotal} tax={tax} serviceCharge={serviceCharge} discount={discount} total={total} />
          <div className="rounded-2xl border bg-card p-4 shadow-sm">
            <p className="mb-2 text-sm font-semibold">Payment Method</p>
            <div className="flex gap-2">
              <button
                onClick={() => setPaymentMethod("cash")}
                className={`flex-1 rounded-xl border py-2 text-sm font-medium ${paymentMethod === "cash" ? "border-primary bg-primary text-primary-foreground" : ""}`}
              >
                Cash
              </button>
              <button
                onClick={() => setPaymentMethod("online")}
                className={`flex-1 rounded-xl border py-2 text-sm font-medium ${paymentMethod === "online" ? "border-primary bg-primary text-primary-foreground" : ""}`}
              >
                Online
              </button>
            </div>
          </div>
        </>
      )}

      {isManager ? (
        <Button
          type="button"
          className="w-full"
          onClick={submit}
          disabled={items.length === 0 || !selectedTableId || submitting}
        >
          {submitting ? "Submitting..." : "Send Order"}
        </Button>
      ) : (
        <div className="fixed bottom-20 left-0 right-0 z-40 mx-auto max-w-md px-4">
          <button
            onClick={submit}
            disabled={items.length === 0 || submitting}
            className="w-full rounded-2xl bg-primary py-3.5 text-base font-bold text-primary-foreground shadow-lg disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Send Order"}
          </button>
        </div>
      )}
    </div>
  );
}

function OrderHistory({ orders }: { orders: import("@/lib/types").Order[] }) {
  if (orders.length === 0) return null;
  return (
    <section className="space-y-2 rounded-2xl border border-border/70 bg-card p-4 shadow-sm">
      <h2 className="text-sm font-bold">Earlier orders this session</h2>
      {[...orders].reverse().map((savedOrder) => (
        <div key={savedOrder._id} className="flex items-start justify-between gap-3 border-t border-dashed pt-2 text-xs">
          <div>
            <p className="font-semibold">Table {savedOrder.tableNumber} · Order #{savedOrder._id.slice(-6).toUpperCase()}</p>
            <p className="mt-0.5 text-muted-foreground">Code: <span className="font-bold tracking-wider text-foreground">{savedOrder.confirmationCode}</span> · {statusLabel[savedOrder.status] || savedOrder.status}</p>
          </div>
          <p className="shrink-0 font-semibold">{formatPrice(savedOrder.total)}</p>
        </div>
      ))}
    </section>
  );
}
