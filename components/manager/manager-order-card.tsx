"use client";

import Image from "next/image";
import { Check, Clock3, Printer, Utensils } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { RESTAURANT_TIME_ZONE } from "@/lib/restaurant-time";
import { MenuImage } from "@/components/customer/menu-image";
import type { ManagerOrder, ManagerOrderStatus } from "@/lib/manager-types";

const statusPresentation: Record<ManagerOrderStatus, { label: string; className: string }> = {
  confirmed: { label: "New", className: "bg-orange-100 text-orange-800 ring-orange-200 dark:bg-orange-400/10 dark:text-orange-200 dark:ring-orange-300/20" },
  preparing: { label: "Preparing", className: "bg-sky-100 text-sky-800 ring-sky-200 dark:bg-sky-400/10 dark:text-sky-200 dark:ring-sky-300/20" },
  ready: { label: "Ready", className: "bg-emerald-100 text-emerald-800 ring-emerald-200 dark:bg-emerald-400/10 dark:text-emerald-200 dark:ring-emerald-300/20" },
  served: { label: "Served", className: "bg-muted text-muted-foreground ring-border" },
};

const nextAction: Partial<Record<ManagerOrderStatus, { status: ManagerOrderStatus; label: string }>> = {
  confirmed: { status: "preparing", label: "Start Preparing" },
  preparing: { status: "ready", label: "Mark Ready" },
  ready: { status: "served", label: "Mark Served" },
};

export function displayTableNumber(value: string) {
  const clean = value.trim();
  const numbered = clean.match(/^T\s*(\d+)$/i);
  if (numbered) return `Table ${numbered[1]}`;
  return /^table\s/i.test(clean) ? clean : `Table ${clean || "—"}`;
}

export function orderArrivalTime(order: ManagerOrder) {
  return order.confirmedAt || order.createdAt;
}

function timeAgo(value: string, now: number) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "Time unavailable";
  const minutes = Math.max(0, Math.floor((now - timestamp) / 60_000));
  if (minutes < 1) return "Just arrived";
  if (minutes < 60) return `Waiting ${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return `Waiting ${hours}h ${remaining}m`;
}

function dateAndTime(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Time unavailable";
  return new Intl.DateTimeFormat("en-BD", {
    timeZone: RESTAURANT_TIME_ZONE,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function ManagerOrderCard({
  order,
  now,
  busy,
  printing,
  restaurantName,
  logo,
  includeRestaurantName,
  onAdvance,
  onPrint,
}: {
  order: ManagerOrder;
  now: number;
  busy: boolean;
  printing: boolean;
  restaurantName: string;
  logo: string;
  includeRestaurantName: boolean;
  onAdvance: (id: string, status: ManagerOrderStatus) => void;
  onPrint: (order: ManagerOrder) => void;
}) {
  const presentation = statusPresentation[order.status];
  const action = nextAction[order.status];
  const arrival = orderArrivalTime(order);
  const orderNumber = order._id.slice(-6).toUpperCase();

  return <article id={`manager-order-${order._id}`} className={`rounded-3xl border border-border/70 bg-card p-4 shadow-sm ${printing ? "manager-print-target" : ""}`}>
    <div className={`hidden print-header ${includeRestaurantName ? "" : "manager-hide-brand"}`}>
      <div className="flex items-center gap-3 border-b pb-3">
        <Image src={logo} alt={`${restaurantName} logo`} width={64} height={40} className="h-9 w-auto object-contain" />
        <div><p className="text-lg font-extrabold">{restaurantName}</p><p className="text-xs">Restaurant order ticket</p></div>
      </div>
    </div>

    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-extrabold tracking-tight">Order #{orderNumber}</h2>
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${presentation.className}`}>{presentation.label}</span>
        </div>
        <p className="mt-1 text-sm font-semibold">{displayTableNumber(order.tableNumber)}</p>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>{dateAndTime(arrival)}</span>
          <span className="inline-flex items-center gap-1"><Clock3 className="size-3.5" />{timeAgo(arrival, now)}</span>
        </div>
      </div>
      <div className="manager-screen-only flex items-center gap-2">
        <button type="button" onClick={() => onPrint(order)} disabled={Boolean(order.printedAt)} className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50">
          <Printer className="size-4" /> Print
        </button>
        {action ? <button type="button" disabled={busy} onClick={() => onAdvance(order._id, action.status)} className="inline-flex items-center gap-2 rounded-xl bg-ros-accent px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105 disabled:cursor-wait disabled:opacity-60">
          {busy ? <Clock3 className="size-4 animate-pulse" /> : <Check className="size-4" />}{busy ? "Updating…" : action.label}
        </button> : <span className="inline-flex items-center gap-1 rounded-xl bg-muted px-3 py-2 text-xs font-semibold text-muted-foreground"><Check className="size-4" /> Served</span>}
      </div>
    </div>

    {order.printedAt && <p className="manager-screen-only mt-3 inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground"><Printer className="size-3" /> Print initiated</p>}

    <div className="my-4 h-px bg-border/70" />
    <div className="space-y-3">
      {order.items.map((item, index) => <div key={`${item.menuItemId}-${index}`} className="flex gap-3">
        <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-muted print:hidden">
          {item.image ? <MenuImage src={item.image} alt={item.name} sizes="56px" /> : <Utensils className="absolute inset-0 m-auto size-5 text-muted-foreground" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0"><p className="text-sm font-semibold">{item.name}</p><p className="text-xs text-muted-foreground">{formatPrice(item.price)} each × {item.quantity}</p></div>
            <p className="shrink-0 text-sm font-bold">{formatPrice(item.lineTotal)}</p>
          </div>
          {item.note ? <p className="mt-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-950 dark:bg-amber-300/10 dark:text-amber-100">Note: {item.note}</p> : <p className="mt-1 text-[11px] text-muted-foreground">No special instructions</p>}
        </div>
      </div>)}
    </div>

    <div className="mt-4 space-y-1.5 border-t border-dashed pt-3 text-sm">
      <MoneyRow label="Subtotal" value={order.subtotal} />
      <MoneyRow label="Tax" value={order.tax} />
      <MoneyRow label="Service charge" value={order.serviceCharge} />
      {order.discount > 0 && <MoneyRow label="Discount" value={-order.discount} />}
      <div className="flex items-center justify-between border-t border-border/70 pt-2 text-base font-extrabold"><span>Total</span><span className="text-ros-accent">{formatPrice(order.total)}</span></div>
    </div>

    {includeRestaurantName && <div className="hidden print:block border-t border-dashed pt-3 text-xs text-muted-foreground print-footer">Printed from {restaurantName} Manager</div>}
  </article>;
}

function MoneyRow({ label, value }: { label: string; value: number }) {
  return <div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">{label}</span><span className="font-medium">{formatPrice(value)}</span></div>;
}
