"use client";

import { useEffect, useState } from "react";
import OrderPage, { type OrderTable } from "@/components/customer/order-page";
import { OrderProgressTracker } from "@/components/customer/order-progress-tracker";
import { ConfirmOrder } from "@/components/waiter/confirm-order";
import { formatPrice } from "@/lib/format";
import type { ManagerOrder } from "@/lib/manager-types";

type ManagedTable = { _id: string; number: string; name: string; active: boolean };
type PlacedOrder = Pick<ManagerOrder, "_id" | "tableNumber" | "total" | "createdAt" | "status"> & {
  items: { name: string; quantity: number }[];
};

export default function ManagerOrderPage() {
  const [tables, setTables] = useState<OrderTable[]>([]);
  const [tableError, setTableError] = useState("");
  const [orders, setOrders] = useState<PlacedOrder[] | null>(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/manager/manage/tables", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load active tables.");
        const data: { tables: ManagedTable[] } = await response.json();
        setTables(data.tables.filter((table) => table.active).map(({ _id, number, name }) => ({ id: _id, number, name })));
      })
      .catch(() => {
        if (!controller.signal.aborted) setTableError("Could not load active tables. Reload the page to try again.");
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let timer: number;
    const refresh = async () => {
      try {
        const response = await fetch("/api/manager/orders?scope=mine", { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load your orders.");
        if (!controller.signal.aborted) {
          setOrders(data.orders);
          setError("");
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setOrders(null);
          setError(cause instanceof Error ? cause.message : "Could not load your orders.");
        }
      } finally {
        if (!controller.signal.aborted) timer = window.setTimeout(refresh, 8000);
      }
    };
    void refresh();
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [revision]);

  return (
    <div className="mx-auto max-w-md space-y-6 pb-24 md:pb-4">
      <section className="space-y-3">
        <h2 className="text-base font-bold">Place an order</h2>
        {tableError && <p role="alert" className="text-sm text-destructive">{tableError}</p>}
        <OrderPage requireTableSelection manager={{ tables, onPlaced: () => setRevision((value) => value + 1) }} />
      </section>
      <ConfirmOrder tables={tables} />
      <section className="space-y-3">
        <h2 className="text-base font-bold">Orders you placed</h2>
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p>
          : orders === null ? <p role="status">Loading orders...</p>
          : orders.length === 0 && <p className="text-sm text-muted-foreground">You have not placed any orders yet.</p>}
        {orders?.map((order) => (
          <article key={order._id} className="space-y-3 rounded-2xl border bg-card p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3 font-bold">
              <span>Table {order.tableNumber}</span><span>{formatPrice(order.total)}</span>
            </div>
            <time dateTime={order.createdAt} className="text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleString()}</time>
            <ul className="space-y-1 text-sm">
              {order.items.map((item, index) => <li key={index}>{item.quantity} &times; {item.name}</li>)}
            </ul>
            <OrderProgressTracker status={order.status} />
          </article>
        ))}
      </section>
    </div>
  );
}
