"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusiness, Calculator, Menu, ShoppingBag } from "lucide-react";
import { CustomerHeader } from "@/components/customer/customer-header";
import { CartProvider } from "@/components/customer/cart-context";
import { ToastProvider } from "@/components/customer/toast-provider";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/manager/menu", label: "Menu", icon: Menu },
  { href: "/manager/calculator", label: "Calculator", icon: Calculator },
  { href: "/manager/orders", label: "Order", icon: ShoppingBag },
  { href: "/manager/manage", label: "Manage", icon: BriefcaseBusiness },
];

function ManagerBottomNav() {
  const pathname = usePathname() ?? "";
  return <nav className="bg-gradient-cream fixed bottom-0 left-0 right-0 z-40 border-t border-border/60 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
    <div className="mx-auto flex max-w-md items-center justify-around px-1.5 py-2">
      {tabs.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || (href === "/manager/manage" && (pathname.startsWith("/manager/manage") || pathname.startsWith("/manager/settings"))) || (href === "/manager/orders" && pathname.startsWith("/manager/orders"));
        return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn(
          "flex flex-1 flex-col items-center gap-0.5 rounded-full px-1.5 py-2 text-[11px] transition",
          active ? "bg-[#fff3d6] font-semibold text-ros-accent shadow-sm dark:bg-white/10 dark:text-ros-accent" : "text-muted-foreground hover:bg-muted",
        )}>
          <Icon className="size-5" />
          <span>{label}</span>
        </Link>;
      })}
    </div>
  </nav>;
}

export function ManagerShell({ children }: { children: React.ReactNode }) {
  return <ToastProvider><CartProvider table={null}>
    <div className="bg-gradient-cream min-h-svh text-foreground">
      <CustomerHeader table={null} manager={{ name: "Manager" }} />
      <main className="manager-print-content mx-auto min-h-svh max-w-md px-0 pb-28 pt-2">{children}</main>
      <ManagerBottomNav />
    </div>
  </CartProvider></ToastProvider>;
}
