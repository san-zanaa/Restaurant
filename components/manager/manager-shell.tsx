"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { useState } from "react";
import {
  Activity,
  BriefcaseBusiness,
  Calculator,
  ClipboardList,
  ChefHat,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Settings,
  ShoppingBag,
  Table2,
  Users,
} from "lucide-react";
import { CartProvider } from "@/components/customer/cart-context";
import { ToastProvider } from "@/components/customer/toast-provider";
import { cn } from "@/lib/utils";
import { authClient } from "@/lib/auth-client";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";

const groups: { label: string; items: { href: string; label: string; icon: typeof LayoutDashboard }[] }[] = [
  {
    label: "Operations",
    items: [
      { href: "/manager", label: "Summary", icon: Activity },
      { href: "/manager/order", label: "Order", icon: ShoppingBag },
      { href: "/manager/orders", label: "Order Board", icon: ClipboardList },
      { href: "/manager/menu", label: "Menu", icon: LayoutDashboard },
      { href: "/manager/calculator", label: "Calculator", icon: Calculator },
    ],
  },
  {
    label: "Management",
    items: [
      { href: "/manager/manage", label: "Management", icon: BriefcaseBusiness },
      { href: "/manager/manage/tables", label: "Tables", icon: Table2 },
      { href: "/manager/manage/staff", label: "Staff", icon: Users },
      { href: "/manager/manage/menu", label: "Menu edits", icon: ChefHat },
      { href: "/manager/settings", label: "Settings", icon: Settings },
    ],
  },
];

const allItems = groups.flatMap((group) => group.items);

function findItem(pathname: string) {
  const match = allItems
    .filter((item) => (item.href === "/manager" ? pathname === "/manager" : pathname.startsWith(item.href)))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return match ?? allItems[0];
}

function isActive(pathname: string, href: string) {
  if (href === "/manager") return pathname === "/manager";
  if (href === "/manager/manage") {
    return pathname === "/manager/manage" || pathname.startsWith("/manager/manage") || pathname.startsWith("/manager/settings");
  }
  if (href === "/manager/orders") return pathname.startsWith("/manager/orders");
  return pathname === href || pathname.startsWith(href + "/");
}

const tabs = [
  { href: "/manager/menu", label: "Menu", icon: LayoutDashboard },
  { href: "/manager", label: "Summary", icon: Activity },
  { href: "/manager/order", label: "Order", icon: ShoppingBag },
  { href: "/manager/orders", label: "Board", icon: ClipboardList },
  { href: "/manager/manage", label: "Manage", icon: BriefcaseBusiness },
];

function ManagerBottomNav() {
  const pathname = usePathname() ?? "";
  return (
    <nav className="bg-gradient-cream fixed bottom-0 left-0 right-0 z-40 border-t border-border/60 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] md:hidden">
      <div className="mx-auto flex max-w-md items-center justify-around px-1.5 py-2">
        {tabs.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center gap-0.5 rounded-full px-1.5 py-2 text-[11px] transition",
                active ? "bg-[#fff3d6] font-semibold text-ros-accent shadow-sm dark:bg-white/10 dark:text-ros-accent" : "text-muted-foreground hover:bg-muted",
              )}
            >
              <Icon className="size-5" />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function ManagerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const current = findItem(pathname);

  const signOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await authClient.signOut();
      router.replace("/signin?choice=staff");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const initials = "M";

  return (
    <TooltipProvider>
      <ToastProvider>
        <CartProvider table={null}>
          <SidebarProvider className="[&>[data-slot=sidebar]]:shrink-0">
            <Sidebar side="left" variant="inset" collapsible="icon" className="hidden md:flex">
              <SidebarHeader>
                <div className="flex items-center gap-2.5 px-2 py-1.5 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:justify-center">
                  <span className="relative flex size-9 shrink-0 items-center justify-center rounded-xl bg-ros-accent/10">
                    <Image src="/assets/Chef Hat Cutlery Emblem.png" alt="Restaurant logo" fill sizes="36px" className="object-contain py-1.5" />
                  </span>
                  <span className="min-w-0 group-data-[collapsible=icon]:hidden">
                    <span className="block truncate text-sm font-extrabold tracking-tight">RestaurantOS</span>
                    <span className="block truncate text-[11px] font-semibold text-ros-accent uppercase tracking-[0.14em]">Manager console</span>
                  </span>
                </div>
              </SidebarHeader>

              <SidebarContent>
                {groups.map((group) => (
                  <SidebarGroup key={group.label}>
                    <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                    <SidebarMenu>
                      {group.items.map((item) => {
                        const active = current.href === item.href && isActive(pathname, item.href);
                        return (
                          <SidebarMenuItem key={item.href}>
                            <SidebarMenuButton
                              render={<Link href={item.href} />}
                              isActive={active}
                              tooltip={item.label}
                            >
                              <item.icon />
                              <span>{item.label}</span>
                            </SidebarMenuButton>
                          </SidebarMenuItem>
                        );
                      })}
                    </SidebarMenu>
                  </SidebarGroup>
                ))}
              </SidebarContent>

              <SidebarSeparator />
              <SidebarFooter>
                <div className="group-data-[collapsible=icon]:hidden">
                  <p className="truncate px-2 text-xs text-muted-foreground">Manager access</p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <button
                        type="button"
                        className="flex w-full items-center gap-2.5 rounded-md p-2 text-left transition hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring outline-none group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0"
                      >
                        <Avatar className="size-8">
                          <AvatarFallback className="rounded-lg bg-ros-accent/10 text-xs font-bold text-ros-accent">{initials}</AvatarFallback>
                        </Avatar>
                        <span className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                          <span className="block truncate text-sm font-semibold">Manager</span>
                          <span className="block truncate text-xs text-muted-foreground">Operations</span>
                        </span>
                      </button>
                    }
                  />
                  <DropdownMenuContent side="right" align="start" className="w-64">
                    <DropdownMenuLabel className="truncate">Manager</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem render={<Link href="/" />}>
                      <ExternalLink /> Open customer menu
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => void signOut()} disabled={signingOut}>
                      <LogOut /> {signingOut ? "Signing out…" : "Sign out"}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </SidebarFooter>
              <SidebarRail />
            </Sidebar>

            <SidebarInset className="bg-gradient-cream min-w-0">
              <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border/70 bg-background/85 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70 md:px-6">
                <SidebarTrigger className="md:hidden" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                    <Link href="/manager" className="hover:text-foreground">Manager</Link>
                    <span aria-hidden="true">/</span>
                    <span className="truncate text-foreground">{current.label}</span>
                  </div>
                  <h1 className="truncate text-base font-extrabold tracking-tight md:text-lg">{current.label}</h1>
                </div>
                <Badge variant="secondary" className="hidden lg:inline-flex">Manager access</Badge>
                <Link href="/" aria-label="Customer menu" className={buttonVariants({ variant: "outline", size: "sm" })}>
                  <ExternalLink />
                  <span className="hidden sm:inline">Customer menu</span>
                </Link>
                <Button variant="ghost" size="icon-sm" onClick={() => void signOut()} disabled={signingOut} title="Sign out" aria-label="Sign out">
                  <LogOut />
                </Button>
              </header>

              <div className="manager-print-content mx-auto w-full min-w-0 max-w-[1500px] flex-1 px-4 py-6 md:px-6 lg:px-8">
                <div className="mb-5 hidden md:block">
                  <p className="text-sm text-muted-foreground">Manage restaurant operations.</p>
                </div>
                {children}
              </div>
            </SidebarInset>
            <ManagerBottomNav />
          </SidebarProvider>
        </CartProvider>
      </ToastProvider>
    </TooltipProvider>
  );
}
