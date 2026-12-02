"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, LayoutDashboard, ShoppingBag, Calculator } from "lucide-react";
import { CustomerHeader } from "@/components/customer/customer-header";
import { CartProvider, useCart } from "@/components/customer/cart-context";
import { ToastProvider } from "@/components/customer/toast-provider";
import { cn } from "@/lib/utils";
import { WaiterNotifications } from "@/components/waiter/waiter-notifications";

function WaiterNavigation() {
  const pathname = usePathname() ?? "";
  const { totalCount } = useCart();
  const tabs = [
    { href: "/waiter", label: "Menu", icon: LayoutDashboard },
    { href: "/waiter/calculator", label: "Calculator", icon: Calculator },
    { href: "/waiter/order", label: "Order", icon: ShoppingBag },
    { href: "/waiter/tasks", label: "Tasks", icon: ClipboardList },
  ];
  return <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-gradient-cream shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
    <div className="mx-auto flex max-w-md items-center justify-around px-1 py-2">
      {tabs.map(({ href, label, icon: Icon }) => {
        const active = href === "/waiter" ? pathname === href : pathname.startsWith(href);
        return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn("relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-full px-1 py-2 text-[10px] transition sm:text-[11px]", active ? "bg-[#fff3d6] font-semibold text-ros-accent dark:bg-white/10" : "text-muted-foreground hover:bg-muted")}>
          <span className="relative"><Icon className="size-5" />{label === "Order" && totalCount > 0 && <span className="absolute -right-2 -top-2 flex size-4 items-center justify-center rounded-full bg-ros-accent text-[9px] text-white">{totalCount > 9 ? "9+" : totalCount}</span>}</span>
          <span className="truncate">{label}</span>
        </Link>;
      })}
    </div>
  </nav>;
}

export function WaiterShell({ children, user }: { children: React.ReactNode; user: { name: string; email: string } }) {
  return <ToastProvider><CartProvider table={null}>
    <div className="min-h-svh bg-gradient-cream">
      <CustomerHeader table={null} waiter={user} />
      <WaiterNotifications />
      <main className="mx-auto min-h-[calc(100svh-64px)] max-w-md px-4 pb-28 pt-4">{children}</main>
      <WaiterNavigation />
    </div>
  </CartProvider></ToastProvider>;
}
