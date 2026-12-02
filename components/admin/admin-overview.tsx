"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CircleAlert,
  Clock3,
  DollarSign,
  PhoneCall,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/lib/format";

type Overview = {
  date: string;
  ordersToday: {
    total: number;
    confirmed: number;
    preparing: number;
    ready: number;
    served: number;
    rejected: number;
    pendingApproval: number;
  };
  revenueToday: number;
  confirmedToday: number;
  openServiceCalls: number;
  approvalsPending: number;
  menu: { total: number; unavailable: number };
  tables: { active: number; total: number };
  staff: Record<string, number>;
  users: Record<string, number>;
  week: { date: string; count: number; total: number }[];
  recentOrders: {
    _id: string;
    tableNumber: string;
    status: string;
    total: number;
    itemCount: number;
    confirmedAt: string | null;
    createdAt: string | null;
  }[];
};

const statusStyles: Record<string, string> = {
  confirmed: "bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-200",
  preparing: "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200",
  ready: "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200",
  served: "bg-slate-200 text-slate-700 dark:bg-slate-400/15 dark:text-slate-200",
};

const flow = [
  { key: "confirmed", label: "Confirmed", tone: "bg-sky-500" },
  { key: "preparing", label: "Preparing", tone: "bg-amber-500" },
  { key: "ready", label: "Ready", tone: "bg-emerald-500" },
  { key: "served", label: "Served", tone: "bg-slate-500" },
] as const;

export function AdminOverview() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const loadVersion = useRef(0);

  const load = useCallback(async () => {
    const version = ++loadVersion.current;
    try {
      const response = await fetch("/api/admin/overview", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not load the dashboard");
      if (version !== loadVersion.current) return;
      setData(payload as Overview);
      setError("");
      setUpdatedAt(new Date());
    } catch (e) {
      if (version !== loadVersion.current) return;
      setError(e instanceof Error ? e.message : "Could not load the dashboard");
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

  const maxWeekCount = useMemo(() => Math.max(1, ...(data?.week.map((day) => day.count) ?? [1])), [data]);
  const flowTotal = Math.max(1, (data?.ordersToday.confirmed ?? 0) + (data?.ordersToday.preparing ?? 0) + (data?.ordersToday.ready ?? 0) + (data?.ordersToday.served ?? 0));

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((index) => <Skeleton key={index} className="h-32 rounded-2xl" />)}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <Card className="border-destructive/30">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <CircleAlert className="size-8 text-destructive" />
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button variant="outline" onClick={() => { setLoading(true); void load(); }}>
            <RefreshCw /> Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const stats = [
    { label: "Revenue today", value: formatPrice(data?.revenueToday ?? 0), hint: `${data?.confirmedToday ?? 0} confirmed orders`, icon: DollarSign },
    { label: "Orders today", value: String(data?.ordersToday.total ?? 0), hint: `${data?.ordersToday.pendingApproval ?? 0} awaiting a staff code`, icon: ShoppingBag },
    { label: "Pending approvals", value: String(data?.approvalsPending ?? 0), hint: "Menu changes from managers", icon: BadgeCheck, href: "/admin/approvals" },
    { label: "Open service calls", value: String(data?.openServiceCalls ?? 0), hint: "Tables calling staff", icon: PhoneCall, href: "/admin/staff" },
  ];

  const attention = [
    { label: `${data?.approvalsPending ?? 0} menu changes waiting for approval`, href: "/admin/approvals", show: (data?.approvalsPending ?? 0) > 0 },
    { label: `${data?.ordersToday.pendingApproval ?? 0} orders waiting for confirmation`, href: "/admin/orders", show: (data?.ordersToday.pendingApproval ?? 0) > 0 },
    { label: `${data?.menu.unavailable ?? 0} dishes marked sold out`, href: "/admin/menu", show: (data?.menu.unavailable ?? 0) > 0 },
  ].filter((item) => item.show);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-ros-accent uppercase">Live overview</p>
          <h2 className="mt-1 text-lg font-extrabold tracking-tight md:text-xl">Today at a glance</h2>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {updatedAt && <span>Updated {updatedAt.toLocaleTimeString()}</span>}
          <Button variant="outline" size="sm" onClick={() => void load()}>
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
            <Card className="h-full border-border/70 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.label}</CardTitle>
                <span className="flex size-9 items-center justify-center rounded-xl bg-ros-accent/10 text-ros-accent">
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
          <CardContent className="space-y-5">
            <div className="space-y-3">
              {flow.map((step) => {
                const value = data?.ordersToday[step.key] ?? 0;
                const width = Math.round((value / flowTotal) * 100);
                return (
                  <div key={step.key} className="flex items-center gap-3">
                    <span className="w-24 shrink-0 text-sm font-medium">{step.label}</span>
                    <span className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
                      <span className={`block h-full rounded-full ${step.tone} transition-all`} style={{ width: `${width}%` }} />
                    </span>
                    <span className="w-8 shrink-0 text-right text-sm font-bold tabular-nums">{value}</span>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-border/70 pt-4">
              <div className="mb-3 flex items-baseline justify-between">
                <h3 className="text-sm font-bold">Last 7 days</h3>
                <p className="text-xs text-muted-foreground">
                  {data?.week.reduce((sum, day) => sum + day.count, 0) ?? 0} orders · {formatPrice(data?.week.reduce((sum, day) => sum + day.total, 0) ?? 0)}
                </p>
              </div>
              <div className="flex h-36 items-end gap-2">
                {(data?.week ?? []).map((day) => (
                  <div key={day.date} className="group flex min-w-0 flex-1 flex-col items-center gap-2">
                    <span className="text-[11px] font-semibold tabular-nums text-muted-foreground opacity-0 transition group-hover:opacity-100">
                      {day.count}
                    </span>
                    <div
                      className="w-full rounded-t-md bg-ros-accent/80 transition-all group-hover:bg-ros-accent"
                      style={{ height: `${Math.max(4, Math.round((day.count / maxWeekCount) * 100))}%` }}
                      title={`${day.date}: ${day.count} orders`}
                    />
                    <span className="text-[11px] text-muted-foreground">{weekday(day.date)}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-bold">Needs attention</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {attention.length === 0 ? (
              <div className="flex items-center gap-3 rounded-xl border border-emerald-200/70 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-100">
                <BadgeCheck className="size-5 shrink-0" /> Everything is up to date.
              </div>
            ) : (
              attention.map((item) => (
                <Link key={item.label} href={item.href} className="group flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background p-3 text-sm font-medium transition hover:border-ros-accent/50 hover:bg-ros-accent/5">
                  {item.label}
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-ros-accent" />
                </Link>
              ))
            )}

            <div className="grid grid-cols-2 gap-2 border-t border-border/70 pt-3 text-sm">
              <MiniStat label="Tables" value={`${data?.tables.active ?? 0}/${data?.tables.total ?? 0}`} />
              <MiniStat label="Menu items" value={String(data?.menu.total ?? 0)} />
              <MiniStat label="Active staff" value={String(data?.staff.active ?? 0)} />
              <MiniStat label="Accounts" value={String(Object.values(data?.users ?? {}).reduce((sum, count) => sum + count, 0))} />
            </div>
          </CardContent>
        </Card>
      </section>

      <Card className="border-border/70 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base font-bold">Recent orders</CardTitle>
          <Link href="/admin/orders" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Open orders <ArrowRight />
          </Link>
        </CardHeader>
        <CardContent>
          {!data?.recentOrders.length ? (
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
                  {data.recentOrders.map((order) => (
                    <tr key={order._id} className="border-b border-border/50 last:border-0">
                      <td className="py-2.5 pr-4 font-semibold">{order.tableNumber || "—"}</td>
                      <td className="py-2.5 pr-4">
                        <Badge variant="secondary" className={statusStyles[order.status] ?? ""}>{order.status}</Badge>
                      </td>
                      <td className="py-2.5 pr-4 text-muted-foreground">{order.itemCount}</td>
                      <td className="py-2.5 pr-4 font-semibold tabular-nums">{formatPrice(order.total)}</td>
                      <td className="py-2.5 text-muted-foreground">
                        {relativeTime(order.confirmedAt ?? order.createdAt)}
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

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/60 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-extrabold tabular-nums">{value}</p>
    </div>
  );
}

function weekday(date: string) {
  return new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

function relativeTime(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const minutes = Math.round((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
