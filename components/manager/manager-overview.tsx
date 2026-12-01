"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ClipboardList,
  Clock3,
  RefreshCw,
  ShoppingBag,
  Table2,
  Users,
  ChefHat,
  Settings,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/lib/format";
import { getRestaurantDateString } from "@/lib/restaurant-time";
import type { ManagerOrder } from "@/lib/manager-types";

type OrdersResponse = { orders: ManagerOrder[] };

const statusStyles: Record<string, string> = {
  confirmed: "bg-orange-100 text-orange-800 dark:bg-orange-400/15 dark:text-orange-200",
  preparing: "bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-200",
  ready: "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200",
  served: "bg-slate-200 text-slate-700 dark:bg-slate-400/15 dark:text-slate-200",
};

export function ManagerOverview() {
  const [orders, setOrders] = useState<ManagerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const loadVersion = useRef(0);

  const load = useCallback(async () => {
    const version = ++loadVersion.current;
    try {
      const response = await fetch(`/api/manager/orders?date=${encodeURIComponent(getRestaurantDateString())}`, { cache: "no-store" });
      const data = (await response.json()) as OrdersResponse;
      if (!response.ok) throw new Error((data as unknown as { error?: string }).error || "Could not load orders");
      if (version !== loadVersion.current) return;
      setOrders(data.orders ?? []);
      setError("");
      setUpdatedAt(new Date());
    } catch (e) {
      if (version !== loadVersion.current) return;
      setError(e instanceof Error ? e.message : "Could not load orders");
    } finally {
      if (version === loadVersion.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const first = window.setTimeout(() => void load(), 0);
    const poll = window.setInterval(() => void load(), 15_000);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(poll);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  const counts = useMemo(() => ({
    confirmed: orders.filter((o) => o.status === "confirmed").length,
    preparing: orders.filter((o) => o.status === "preparing").length,
    ready: orders.filter((o) => o.status === "ready").length,
    served: orders.filter((o) => o.status === "served").length,
    total: orders.length,
    revenue: orders.reduce((sum, o) => sum + (o.total ?? 0), 0),
  }), [orders]);

  const recent = useMemo(
    () => [...orders].sort((a, b) => (b.confirmedAt || b.createdAt || "").localeCompare(a.confirmedAt || a.createdAt || "")).slice(0, 6),
    [orders],
  );

  if (loading && orders.length === 0) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  const stats = [
    { label: "Orders today", value: String(counts.total), hint: `${counts.confirmed} new, ${counts.ready} ready`, icon: ShoppingBag },
    { label: "Revenue today", value: formatPrice(counts.revenue), hint: `${counts.served} served`, icon: ClipboardList },
    { label: "New orders", value: String(counts.confirmed), hint: "Waiting to be prepared", icon: Clock3, href: "/manager/orders" },
    { label: "Ready to serve", value: String(counts.ready), hint: "Waiting for pickup", icon: Table2, href: "/manager/orders" },
  ];

  const quickLinks = [
    { label: "Open orders board", href: "/manager/orders", icon: ShoppingBag },
    { label: "Manage tables", href: "/manager/manage/tables", icon: Table2 },
    { label: "Manage waiters", href: "/manager/manage/staff", icon: Users },
    { label: "Edit menu", href: "/manager/manage/menu", icon: ChefHat },
    { label: "Settings", href: "/manager/settings", icon: Settings },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-ros-accent/10 via-transparent to-transparent p-4 md:p-5">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-ros-accent uppercase">Live overview</p>
          <h2 className="mt-1 text-lg font-extrabold tracking-tight md:text-xl">Today at a glance</h2>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {updatedAt && <span>Updated {updatedAt.toLocaleTimeString()}</span>}
          <Button variant="outline" size="sm" onClick={() => { setLoading(true); void load(); }}>
            <RefreshCw className={loading ? "animate-spin" : ""} /> Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-300/10 dark:text-amber-100">
          <Clock3 className="size-4 shrink-0" /> {error}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const body = (
            <Card className="h-full border-0 bg-gradient-to-br from-ros-accent/10 via-background to-background shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.label}</CardTitle>
                <span className="flex size-10 items-center justify-center rounded-xl bg-ros-accent/15 text-ros-accent shadow-sm">
                  <stat.icon className="size-5" />
                </span>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-extrabold tracking-tight tabular-nums">{stat.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{stat.hint}</p>
              </CardContent>
            </Card>
          );
          return stat.href ? (
            <Link key={stat.label} href={stat.href} className="block">{body}</Link>
          ) : (
            <div key={stat.label}>{body}</div>
          );
        })}
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="border-border/70 shadow-sm lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base font-bold">Order flow today</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { key: "confirmed", label: "New", tone: "bg-orange-500", value: counts.confirmed },
              { key: "preparing", label: "Preparing", tone: "bg-sky-500", value: counts.preparing },
              { key: "ready", label: "Ready", tone: "bg-emerald-500", value: counts.ready },
              { key: "served", label: "Served", tone: "bg-slate-500", value: counts.served },
            ].map((step) => {
              const total = Math.max(1, counts.confirmed + counts.preparing + counts.ready + counts.served);
              const width = Math.round((step.value / total) * 100);
              return (
                <div key={step.key} className="flex items-center gap-3">
                  <span className="w-24 shrink-0 text-sm font-medium">{step.label}</span>
                  <span className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
                    <span className={`block h-full rounded-full ${step.tone} transition-all`} style={{ width: `${width}%` }} />
                  </span>
                  <span className="w-8 shrink-0 text-right text-sm font-bold tabular-nums">{step.value}</span>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-bold">Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {quickLinks.map((item) => (
              <Link key={item.href} href={item.href} className="group flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background p-3 text-sm font-medium transition hover:border-ros-accent/50 hover:bg-ros-accent/5">
                <span className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-ros-accent/10 text-ros-accent">
                    <item.icon className="size-4" />
                  </span>
                  {item.label}
                </span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-ros-accent" />
              </Link>
            ))}
          </CardContent>
        </Card>
      </section>

      <Card className="border-border/70 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base font-bold">Recent orders</CardTitle>
          <Button variant="outline" size="sm" render={<Link href="/manager/orders" />}>
            Open orders <ArrowRight />
          </Button>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No orders yet today.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-4 font-semibold">Table</th>
                    <th className="py-2 pr-4 font-semibold">Status</th>
                    <th className="py-2 pr-4 font-semibold">Items</th>
                    <th className="py-2 pr-4 font-semibold">Total</th>
                    <th className="py-2 font-semibold">Placed</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((order) => (
                    <tr key={order._id} className="border-b border-border/50 last:border-0">
                      <td className="py-2.5 pr-4 font-semibold">{order.tableNumber ? `Table ${order.tableNumber.replace(/^T\s*/i, "")}` : "—"}</td>
                      <td className="py-2.5 pr-4">
                        <Badge variant="secondary" className={statusStyles[order.status] ?? ""}>{order.status}</Badge>
                      </td>
                      <td className="py-2.5 pr-4 text-muted-foreground">{order.items?.length ?? 0}</td>
                      <td className="py-2.5 pr-4 font-semibold tabular-nums">{formatPrice(order.total)}</td>
                      <td className="py-2.5 text-muted-foreground">
                        {order.confirmedAt ? new Date(order.confirmedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
