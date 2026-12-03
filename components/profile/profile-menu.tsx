"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton } from "@/components/ui/sidebar";
import { ProfileSignOut } from "./profile-sign-out";

export function ProfileLink({ area, name: fallbackName, email: fallbackEmail, sidebar = false }: {
  area: "admin" | "waiter";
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
        {area === "waiter" ? initials[0] || "S" : initials || "A"}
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
      <span className="badge badge-xs shrink-0 border-0 bg-ros-accent/10 text-ros-accent group-data-[collapsible=icon]:hidden">Admin</span>
    </SidebarMenuButton>
  );
}

export function ProfileMenu({ area, name: fallbackName, email: fallbackEmail, sidebar = false }: {
  area: "admin" | "manager" | "waiter";
  name?: string;
  email?: string;
  sidebar?: boolean;
}) {
  const { data: session } = useSession();
  const name = session?.user.name || fallbackName || (area === "manager" ? "Manager" : "Staff");
  const email = session?.user.email ?? fallbackEmail;
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const avatar = (
    <Avatar className="size-8 shrink-0" aria-hidden="true">
      <AvatarFallback className="bg-ros-accent/10 text-xs font-bold text-ros-accent">{initials}</AvatarFallback>
    </Avatar>
  );

  return (
    <ProfileSignOut area={area} renderEntry={openConfirmation => (
      <DropdownMenu>
        <DropdownMenuTrigger aria-label="Profile menu" render={sidebar ? (
          <SidebarMenuButton type="button" size="lg" tooltip="Profile"
            className="min-h-12 rounded-xl border border-sidebar-border group-data-[collapsible=icon]:min-h-11 group-data-[collapsible=icon]:min-w-11 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:self-center" />
        ) : <Button type="button" variant="ghost" size="icon" className="size-11 rounded-full border border-ros-accent/30" />}>
          {avatar}
          {sidebar && <>
            <span className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
              <span className="block truncate font-semibold">{name}</span>
              <span className="block truncate text-xs text-muted-foreground">{email}</span>
            </span>
            <ChevronDown className="text-muted-foreground group-data-[collapsible=icon]:hidden" aria-hidden="true" />
          </>}
        </DropdownMenuTrigger>
        <DropdownMenuContent side={sidebar ? "top" : "bottom"} align={sidebar ? "start" : "end"}
          className="w-60 max-w-[calc(100vw-1rem)] rounded-xl">
          <div className="min-w-0 px-2 py-1.5">
            <p className="truncate text-sm font-semibold">{name}</p>
            {email && <p className="truncate text-xs text-muted-foreground">{email}</p>}
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="min-h-11" render={<Link href={`/${area}/profile`} />}>
            <UserRound aria-hidden="true" /> View profile
          </DropdownMenuItem>
          <DropdownMenuItem className="min-h-11" variant="destructive" onClick={openConfirmation}>
            <LogOut aria-hidden="true" /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )} />
  );
}
