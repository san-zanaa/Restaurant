"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { SidebarMenuButton } from "@/components/ui/sidebar";

export function ProfileLink({ area, name: fallbackName, email: fallbackEmail, sidebar = false }: {
  area: "admin" | "manager" | "waiter";
  name: string;
  email?: string;
  sidebar?: boolean;
}) {
  const { data: session } = useSession();
  const href = `/${area}/profile`;
  const active = usePathname() === href;
  const name = session?.user.name || fallbackName;
  const email = session?.user.email ?? fallbackEmail;
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const avatar = (
    <Avatar className="size-8 shrink-0" aria-hidden="true">
      <AvatarFallback className="bg-ros-accent/10 text-xs font-bold text-ros-accent">
        {area === "waiter" ? initials[0] || "S" : initials || fallbackName[0]}
      </AvatarFallback>
    </Avatar>
  );

  if (!sidebar) {
    return (
      <Link href={href} aria-label="Profile" aria-current={active ? "page" : undefined}
        className="flex size-11 items-center justify-center rounded-full border border-ros-accent/30 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ros-accent aria-[current=page]:border-ros-accent aria-[current=page]:bg-ros-accent/15">
        {avatar}
      </Link>
    );
  }

  return (
    <SidebarMenuButton render={<Link href={href} />} size="lg" tooltip="Profile" isActive={active}
      aria-label="Admin profile" aria-current={active ? "page" : undefined}
      className="min-h-12 rounded-xl border border-sidebar-border data-active:border-ros-accent/50 data-active:bg-ros-accent/10 group-data-[collapsible=icon]:min-h-11 group-data-[collapsible=icon]:min-w-11 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:self-center">
      {avatar}
      <span className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
        <span className="block truncate font-semibold">{name}</span>
        <span className="block truncate text-xs text-muted-foreground">{email}</span>
      </span>
      <Badge variant="secondary" className="bg-ros-accent/10 text-ros-accent group-data-[collapsible=icon]:hidden">Admin</Badge>
    </SidebarMenuButton>
  );
}
