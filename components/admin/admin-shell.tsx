"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import {
  BadgeCheck,
  ChefHat,
  House,
  type LucideIcon,
  MoreHorizontal,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Table2,
  Users,
} from "lucide-react";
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
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ProfileSignOut } from "@/components/profile/profile-sign-out";
import { ProfileLink } from "@/components/profile/profile-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ToastProvider } from "@/components/customer/toast-provider";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; title: string; description: string; icon: LucideIcon };

const groups: { label: string; items: NavItem[] }[] = [
  {
    label: "Insights",
    items: [
      { href: "/admin", label: "Overview", title: "Dashboard", description: "Live restaurant activity and totals.", icon: House },
      { href: "/admin/approvals", label: "Approvals", title: "Menu approvals", description: "Review menu changes proposed by managers.", icon: BadgeCheck },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/admin/orders", label: "Orders", title: "Orders", description: "Confirmed staff orders, updated automatically.", icon: ShoppingBag },
      { href: "/admin/menu", label: "Menu", title: "Menu", description: "Add, edit, or remove dishes and set availability.", icon: ChefHat },
      { href: "/admin/tables", label: "Tables", title: "Tables", description: "Add or remove restaurant tables.", icon: Table2 },
      { href: "/admin/staff", label: "Staff", title: "Staff", description: "Manage staff and onboarding codes.", icon: Users },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/admin/users", label: "Users & roles", title: "Users & roles", description: "Provision accounts and assign access levels.", icon: ShieldCheck },
      { href: "/admin/settings", label: "Settings", title: "Settings", description: "Restaurant info, Wi-Fi, printing and notifications.", icon: Settings },
    ],
  },
];

const allItems = groups.flatMap((group) => group.items);

function findItem(pathname: string) {
  const match = allItems
    .filter((item) => (item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href)))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return match ?? allItems[0];
}

export type AdminShellUser = { name: string; email: string };

export function AdminShell({ user, children }: { user: AdminShellUser; children: React.ReactNode }) {
  const pathname = usePathname() ?? "/admin";
  const profileActive = pathname === "/admin/profile";
  const [moreOpen, setMoreOpen] = useState(false);
  const current = useMemo(() => findItem(pathname), [pathname]);
  return (
    <TooltipProvider>
      <ToastProvider>
        <SidebarProvider>
          <Sidebar side="left" variant="inset" collapsible="icon" className="hidden md:flex">
            <SidebarHeader>
              <div className="flex items-center gap-2.5 px-2 py-1.5 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:justify-center">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-ros-accent/10">
                  <Image src="/assets/Chef Hat Cutlery Emblem.png" alt="Restaurant logo" width={40} height={24} className="h-6 w-auto object-contain" />
                </span>
                <span className="min-w-0 group-data-[collapsible=icon]:hidden">
                  <span className="block truncate text-sm font-extrabold tracking-tight">RestaurantOS</span>
                  <span className="block truncate text-[11px] font-semibold text-ros-accent uppercase tracking-[0.14em]">Admin console</span>
                </span>
              </div>
            </SidebarHeader>

            <SidebarContent>
              {groups.map((group) => (
                <SidebarGroup key={group.label}>
                  <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                  <SidebarMenu>
                    {group.items.map((item) => {
                      const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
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
              <ProfileLink area="admin" name={user.name} email={user.email} sidebar />
            </SidebarFooter>
            <SidebarRail />
          </Sidebar>

          <SidebarInset>
            <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border/70 bg-background/85 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70 md:px-6">
              <h1 className="min-w-0 truncate text-base font-semibold tracking-tight md:text-lg">{profileActive ? "Profile" : current.title}</h1>
              <div className="ml-auto flex items-center gap-1">
                <div className="md:hidden"><ProfileLink area="admin" name={user.name} /></div>
                <ProfileSignOut area="admin" iconOnly />
              </div>
            </header>

            <main className={cn("manager-print-content flex-1 px-4 py-6 pb-28 md:px-6 md:py-6 md:pb-6 lg:px-8", "mx-auto w-full max-w-[1500px]")}>
              <div className={cn("mb-5 hidden", !profileActive && "md:block")}>
                <p className="text-sm text-muted-foreground">{current.description}</p>
              </div>
              {children}
            </main>
          </SidebarInset>

          <nav className="bg-gradient-cream fixed bottom-0 left-0 right-0 z-40 border-t border-border/60 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] md:hidden">
            <div className="mx-auto flex max-w-md items-center justify-around px-1.5 py-2">
              {[
                { href: "/admin", label: "Home", icon: House },
                { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
                { href: "/admin/approvals", label: "Approvals", icon: BadgeCheck },
              ].map(({ href, label, icon: Icon }) => {
                const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex flex-1 flex-col items-center gap-0.5 rounded-full px-1.5 py-2 text-[11px] transition",
                      active ? "bg-[#fff3d6] font-semibold text-ros-accent shadow-sm dark:bg-white/10 dark:text-ros-accent" : "text-muted-foreground hover:bg-muted",
                    )}
                  >
                    <Icon className="size-5" />
                    <span>{label}</span>
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                aria-label="More"
                className="flex flex-1 flex-col items-center gap-0.5 rounded-full px-1.5 py-2 text-[11px] text-muted-foreground transition hover:bg-muted"
              >
                <MoreHorizontal className="size-5" />
                <span>More</span>
              </button>
            </div>
          </nav>

          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetContent side="bottom" className="max-h-[80dvh] overflow-y-auto">
              <SheetHeader>
                <SheetTitle>Admin menu</SheetTitle>
              </SheetHeader>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {allItems.map((item) => {
                  const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMoreOpen(false)}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition",
                        active ? "border-ros-accent bg-ros-accent/10 text-ros-accent" : "border-border/70 bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      <item.icon className="size-5" />
                      <span className="text-center leading-tight">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </SheetContent>
          </Sheet>
        </SidebarProvider>
      </ToastProvider>
    </TooltipProvider>
  );
}

export { allItems as adminNavItems, findItem as findAdminNavItem };
export type { NavItem as AdminNavItem };
