"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutDashboard, Gamepad2, ShoppingBag } from "lucide-react";
import { CustomerHeader } from "@/components/customer/customer-header";
import { ToastProvider } from "@/components/customer/toast-provider";
import { CartProvider } from "@/components/customer/cart-context";
import type { TableInfo } from "@/lib/types";
import { useCart } from "@/components/customer/cart-context";
import { cn } from "@/lib/utils";

function BottomNav({ tableId }: { tableId?: string }) {
  const pathname = usePathname() ?? "";
  const { totalCount } = useCart();
  const tabs = tableId
    ? [
        { href: `/table/${tableId}`, label: "Home", icon: Home, isHome: true },
        { href: `/table/${tableId}/menu`, label: "Menu", icon: LayoutDashboard, isHome: false },
        { href: `/table/${tableId}/game`, label: "Game", icon: Gamepad2, isHome: false },
        { href: `/table/${tableId}/order`, label: "Order", icon: ShoppingBag, isHome: false },
      ]
    : [
        { href: "/", label: "Menu", icon: LayoutDashboard, isHome: true },
        { href: "/order", label: "Order", icon: ShoppingBag, isHome: false },
      ];
  return (
    <nav className="bg-gradient-cream fixed bottom-0 left-0 right-0 z-40 border-t border-border/60 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
      <div className="mx-auto flex max-w-md items-center justify-around px-1.5 py-2">
        {tabs.map((t) => {
          const active = t.isHome
            ? pathname === t.href
            : pathname.endsWith(`/${t.label.toLowerCase()}`);
          const Icon = t.icon;
          return (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "flex flex-1 flex-col items-center gap-0.5 rounded-full px-1.5 py-2 text-[11px] transition",
                active
                  ? "bg-[#fff3d6] font-semibold text-ros-accent shadow-sm dark:bg-white/10 dark:text-ros-accent"
                  : "text-muted-foreground hover:bg-muted"
              )}
            >
              <div className="relative">
                <Icon className="size-5" />
                {t.label === "Order" && totalCount > 0 && (
                  <span className="absolute -right-2 -top-2 flex size-4 items-center justify-center rounded-full bg-ros-accent text-[10px] font-bold text-white">
                    {totalCount > 9 ? "9+" : totalCount}
                  </span>
                )}
              </div>
              <span>{t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function CustomerShell({ table, children }: { table: TableInfo | null; children: React.ReactNode }) {
  return (
    <ToastProvider>
      <CartProvider table={table}>
        <div className="bg-gradient-cream min-h-svh">
          <CustomerHeader table={table} />
          <main className="mx-auto max-w-md pb-24 pt-2">{children}</main>
          <BottomNav tableId={table ? table.number || table._id : undefined} />
        </div>
      </CartProvider>
    </ToastProvider>
  );
}
