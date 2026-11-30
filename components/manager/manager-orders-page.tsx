"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, CircleAlert, ClipboardList, Clock3, RefreshCw, Search, X } from "lucide-react";
import { ManagerOrderCard, displayTableNumber } from "@/components/manager/manager-order-card";
import { getRestaurantDateString } from "@/lib/restaurant-time";
import { RESTAURANT_BRAND } from "@/lib/restaurant-config";
import { playManagerOrderSound } from "@/lib/manager-order-sound";
import type { ManagerOrder, ManagerOrderStatus } from "@/lib/manager-types";

type StatusFilter = "all" | "new" | ManagerOrderStatus;

const filters: { id: StatusFilter; label: string; empty: string }[] = [
  { id: "all", label: "All Orders", empty: "No orders were received on this date." },
  { id: "new", label: "New", empty: "No new orders." },
  { id: "preparing", label: "Preparing", empty: "No orders are currently being prepared." },
  { id: "ready", label: "Ready", empty: "No ready orders." },
  { id: "served", label: "Served", empty: "No served orders found." },
];

export function ManagerOrdersPage() {
  const [selectedDate, setSelectedDate] = useState(() => getRestaurantDateString());
  const [orders, setOrders] = useState<ManagerOrder[]>([]);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshWarning, setRefreshWarning] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyIds, setBusyIds] = useState<Set<string>>(() => new Set());
  const [printTargetId, setPrintTargetId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [printingSettings, setPrintingSettings] = useState({ paperSize: "A4", includeRestaurantName: true, restaurantName: RESTAURANT_BRAND.name, logo: RESTAURANT_BRAND.logo });
  const hasLoaded = useRef(false);
  const pendingUpdates = useRef(new Set<string>());
  const printInProgress = useRef(false);
  const loadVersion = useRef(0);
  const seenConfirmedOrderIds = useRef(new Set<string>());
  const orderSoundEnabled = useRef(true);

  useEffect(() => {
    void fetch("/api/manager/settings", { cache: "no-store" }).then((r) => r.json()).then((data) => {
      setPrintingSettings({ paperSize: data.printing?.paperSize ?? "A4", includeRestaurantName: data.printing?.includeRestaurantName !== false, restaurantName: data.restaurant?.name || RESTAURANT_BRAND.name, logo: data.restaurant?.logo || RESTAURANT_BRAND.logo });
      orderSoundEnabled.current = data.notifications?.orderSound !== false;
    }).catch(() => {});
  }, []);

  const loadOrders = useCallback(async () => {
    const version = ++loadVersion.current;
    try {
      const response = await fetch(`/api/manager/orders?date=${encodeURIComponent(selectedDate)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load orders");
      if (version !== loadVersion.current) return;
      const incoming = data.orders as ManagerOrder[];
      const newConfirmation = hasLoaded.current && incoming.some((order) => order.status === "confirmed" && !seenConfirmedOrderIds.current.has(order._id));
      incoming.forEach((order) => {
        if (order.status === "confirmed") seenConfirmedOrderIds.current.add(order._id);
      });
      if (newConfirmation && orderSoundEnabled.current) playManagerOrderSound();
      setOrders((current) => {
        const previous = new Map(current.map((order) => [order._id, order]));
        return incoming.map((serverOrder) => pendingUpdates.current.has(serverOrder._id)
          ? previous.get(serverOrder._id) ?? serverOrder
          : serverOrder);
      });
      hasLoaded.current = true;
      setLoadError("");
      setRefreshWarning("");
    } catch (error) {
      if (version !== loadVersion.current) return;
      const message = error instanceof Error ? error.message : "Could not load orders";
      if (hasLoaded.current) setRefreshWarning("Connection interrupted. Showing the last loaded order data.");
      else setLoadError(message);
    } finally {
      if (version === loadVersion.current) setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    const firstLoad = window.setTimeout(() => void loadOrders(), 0);
    const poll = window.setInterval(() => void loadOrders(), 8000);
    return () => { window.clearTimeout(firstLoad); window.clearInterval(poll); };
  }, [loadOrders]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const counts = useMemo(() => ({
    confirmed: orders.filter((order) => order.status === "confirmed").length,
    preparing: orders.filter((order) => order.status === "preparing").length,
    ready: orders.filter((order) => order.status === "ready").length,
    served: orders.filter((order) => order.status === "served").length,
  }), [orders]);

  const visibleOrders = useMemo(() => {
    const query = search.trim().toLowerCase().replace(/^#/, "");
    return orders.filter((order) => {
      const matchesStatus = filter === "all" || (filter === "new" ? order.status === "confirmed" : order.status === filter);
      if (!matchesStatus) return false;
      if (!query) return true;
      const orderNumber = order._id.slice(-6).toLowerCase();
      const tableNumber = order.tableNumber.replace(/^T\s*/i, "").toLowerCase();
      const rawTableNumber = order.tableNumber.toLowerCase();
      const formattedTable = displayTableNumber(order.tableNumber).toLowerCase();
      return orderNumber.includes(query) || tableNumber.includes(query) || rawTableNumber.includes(query) || formattedTable.includes(query);
    });
  }, [orders, filter, search]);

  const activeFilter = filters.find((item) => item.id === filter) ?? filters[0];

  const changeDate = (date: string) => {
    loadVersion.current += 1;
    setSelectedDate(date);
    setOrders([]);
    seenConfirmedOrderIds.current.clear();
    setLoadError("");
    setRefreshWarning("");
    setLoading(true);
    hasLoaded.current = false;
  };

  const advanceOrder = async (orderId: string, status: ManagerOrderStatus) => {
    if (pendingUpdates.current.has(orderId)) return;
    pendingUpdates.current.add(orderId);
    setBusyIds((current) => new Set(current).add(orderId));
    setActionError("");
    try {
      const response = await fetch(`/api/manager/orders/${encodeURIComponent(orderId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update order");
      setOrders((current) => current.map((order) => order._id === orderId
        ? { ...order, status: data.order.status, updatedAt: data.order.updatedAt }
        : order));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not update order. The saved status is unchanged.");
    } finally {
      pendingUpdates.current.delete(orderId);
      setBusyIds((current) => { const next = new Set(current); next.delete(orderId); return next; });
    }
  };

  const printOrder = (order: ManagerOrder) => {
    if (printInProgress.current || order.printedAt) return;
    printInProgress.current = true;
    setPrintTargetId(order._id);
    window.setTimeout(async () => {
      const printStyle = document.createElement("style");
      const size = printingSettings.paperSize === "80mm" ? "80mm auto" : printingSettings.paperSize;
      printStyle.textContent = `@media print { @page { size: ${size}; margin: 8mm; } }`;
      document.head.appendChild(printStyle);
      try {
        window.print();
        const response = await fetch(`/api/manager/orders/${encodeURIComponent(order._id)}`, { method: "POST" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Print started, but its status could not be saved.");
        setOrders((current) => current.map((item) => item._id === order._id ? { ...item, printedAt: data.printedAt } : item));
      } catch (error) {
        setActionError(error instanceof Error ? error.message : "Could not save print status");
      } finally {
        printStyle.remove();
        setPrintTargetId(null);
        printInProgress.current = false;
      }
    }, 50);
  };

  return <div className="manager-orders-page space-y-5 px-4 pb-4">
    <div className="manager-page-header space-y-3">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-ros-accent uppercase">Restaurant operations</p>
        <h1 className="mt-1 text-xl font-extrabold tracking-tight">Orders</h1>
        <p className="mt-1 text-xs text-muted-foreground">Confirmed waiter orders, updated automatically.</p>
      </div>
      <div className="manager-screen-only flex flex-wrap items-center gap-2 rounded-2xl border border-border/70 bg-card p-2 shadow-sm">
        <CalendarDays className="ml-2 size-4 text-ros-accent" />
        <label className="sr-only" htmlFor="manager-order-date">Order date</label>
        <input id="manager-order-date" type="date" value={selectedDate} max={getRestaurantDateString()} onChange={(event) => changeDate(event.target.value)} className="min-w-0 bg-transparent px-2 py-1.5 text-sm font-medium outline-none" />
        {selectedDate !== getRestaurantDateString() && <button type="button" onClick={() => changeDate(getRestaurantDateString())} className="rounded-lg px-2 py-1.5 text-xs font-bold text-ros-accent hover:bg-ros-accent/10">Today</button>}
        <button type="button" onClick={() => { setLoading(true); void loadOrders(); }} aria-label="Refresh orders" className="flex size-9 items-center justify-center rounded-xl hover:bg-muted"><RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} /></button>
      </div>
    </div>

    <section aria-label="Order status summary" className="manager-summary grid grid-cols-2 gap-2">
      <SummaryCard title="New Orders" value={counts.confirmed} selected={filter === "new"} tone="orange" onClick={() => setFilter(filter === "new" ? "all" : "new")} />
      <SummaryCard title="Preparing" value={counts.preparing} selected={filter === "preparing"} tone="blue" onClick={() => setFilter(filter === "preparing" ? "all" : "preparing")} />
      <SummaryCard title="Ready" value={counts.ready} selected={filter === "ready"} tone="green" onClick={() => setFilter(filter === "ready" ? "all" : "ready")} />
      <SummaryCard title="Served" value={counts.served} selected={filter === "served"} tone="neutral" onClick={() => setFilter(filter === "served" ? "all" : "served")} />
    </section>

    <section className="manager-orders-section space-y-4">
      <div className="manager-orders-controls space-y-3">
        <div className="manager-screen-only flex gap-1 overflow-x-auto rounded-2xl border border-border/70 bg-card p-1 shadow-sm">
          {filters.map((item) => <button key={item.id} type="button" onClick={() => setFilter(item.id)} aria-pressed={filter === item.id} className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition ${filter === item.id ? "bg-foreground text-background shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>{item.label}<span className="ml-1.5 opacity-70">{item.id === "all" ? orders.length : item.id === "new" ? counts.confirmed : counts[item.id]}</span></button>)}
        </div>
        <div className="manager-screen-only flex min-w-0 items-center gap-2 rounded-2xl border border-border/70 bg-card px-3 shadow-sm">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <label className="sr-only" htmlFor="manager-order-search">Search orders</label>
          <input id="manager-order-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search order or table…" className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground" />
          {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="rounded-full p-1 text-muted-foreground hover:bg-muted"><X className="size-4" /></button>}
        </div>
      </div>

      {refreshWarning && <div role="status" className="manager-screen-only flex items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-300/10 dark:text-amber-100"><Clock3 className="size-4 shrink-0" />{refreshWarning}</div>}
      {actionError && <div role="alert" className="manager-screen-only flex items-start justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"><span className="flex items-center gap-2"><CircleAlert className="size-4 shrink-0" />{actionError}</span><button type="button" onClick={() => setActionError("")} className="font-bold">Dismiss</button></div>}

      {loading ? <div className="grid gap-4" aria-label="Loading orders">{[0, 1].map((item) => <div key={item} className="h-72 animate-pulse rounded-3xl border bg-card/70" />)}</div>
        : loadError ? <div role="alert" className="rounded-3xl border border-destructive/30 bg-card p-8 text-center shadow-sm"><CircleAlert className="mx-auto size-8 text-destructive" /><h2 className="mt-3 font-bold">Orders could not be loaded</h2><p className="mt-1 text-sm text-muted-foreground">{loadError}</p><button type="button" onClick={() => { setLoading(true); void loadOrders(); }} className="mt-4 rounded-xl bg-ros-accent px-4 py-2 text-sm font-bold text-white">Retry</button></div>
          : visibleOrders.length === 0 ? <EmptyOrders message={search ? "No orders match your search and selected filters." : activeFilter.empty} />
            : <div className="manager-orders-list grid items-start gap-3">{visibleOrders.map((order) => <ManagerOrderCard key={order._id} order={order} now={now} busy={busyIds.has(order._id)} printing={printTargetId === order._id} restaurantName={printingSettings.restaurantName} logo={printingSettings.logo} includeRestaurantName={printingSettings.includeRestaurantName} onAdvance={advanceOrder} onPrint={printOrder} />)}</div>}

      {!loading && !loadError && <p className="manager-screen-only text-center text-xs text-muted-foreground">Showing {visibleOrders.length} of {orders.length} orders for {selectedDate}. Updates refresh automatically.</p>}
    </section>
  </div>;
}

function SummaryCard({ title, value, selected, tone, onClick }: { title: string; value: number; selected: boolean; tone: "orange" | "blue" | "green" | "neutral"; onClick: () => void }) {
  const tones = {
    orange: "bg-orange-500",
    blue: "bg-sky-500",
    green: "bg-emerald-500",
    neutral: "bg-slate-500",
  };
  return <button type="button" onClick={onClick} aria-pressed={selected} className={`flex min-h-28 items-center justify-between rounded-3xl border bg-card p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5 ${selected ? "border-ros-accent ring-2 ring-ros-accent/20" : "border-border/70"}`}>
    <div><p className="text-xs font-semibold text-muted-foreground sm:text-sm">{title}</p><p className="mt-2 text-3xl font-extrabold tracking-tight">{value}</p></div>
    <span className={`flex size-10 items-center justify-center rounded-2xl text-white ${tones[tone]}`}><ClipboardList className="size-5" /></span>
  </button>;
}

function EmptyOrders({ message }: { message: string }) {
  return <div className="rounded-3xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
    <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-muted"><ClipboardList className="size-7 text-muted-foreground" /></div>
    <h2 className="mt-4 text-base font-bold">No orders to show</h2>
    <p className="mt-1 text-sm text-muted-foreground">{message}</p>
  </div>;
}
