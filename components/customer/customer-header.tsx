"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Bell, Search, X } from "lucide-react";
import { LogOut } from "lucide-react";

import { useToast } from "@/components/customer/toast-provider";
import { authClient } from "@/lib/auth-client";
import { DishPrice } from "@/components/customer/dish-price";
import type { MenuItem } from "@/lib/types";
import { MenuImage } from "@/components/customer/menu-image";
import { RESTAURANT_BRAND } from "@/lib/restaurant-config";

export function CustomerHeader({ table, waiter, manager, wide = false }: { table: { _id: string; number: string } | null; waiter?: { name: string; email: string }; manager?: { name: string }; wide?: boolean }) {
  const { toast } = useToast();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [restaurant, setRestaurant] = useState(RESTAURANT_BRAND);
  const [calling, setCalling] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  useEffect(() => {
    fetch("/api/menu")
      .then((r) => r.json())
      .then((d) => setMenu(d.items || []))
      .catch(() => {});
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.restaurant?.name === "string" && d.restaurant.name.trim()) {
          setRestaurant({
            name: d.restaurant.name.trim(),
            logo: typeof d.restaurant.logo === "string" ? d.restaurant.logo : RESTAURANT_BRAND.logo,
          });
        }
      })
      .catch(() => {});
  }, []);

  const [brandLead, ...brandRest] = restaurant.name.split(/\s+/).filter(Boolean);

  const callWaiter = async () => {
    if (calling || !table) return;
    setCalling(true);
    try {
      const res = await fetch("/api/service-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId: table._id, tableNumber: table.number, type: "waiter" }),
      });
      if (res.ok) toast("Staff have been called", "success");
      else toast("Could not call staff", "error");
    } catch {
      toast("Could not call staff", "error");
    } finally {
      setCalling(false);
    }
  };

  const results = query.trim()
    ? menu.filter((m) => m.name.toLowerCase().includes(query.toLowerCase()) || m.description.toLowerCase().includes(query.toLowerCase()))
    : menu;

  return (
    <>
      <header className="bg-gradient-cream sticky top-0 z-30 border-b border-border/60 backdrop-blur">
        <div className={`mx-auto flex items-center justify-between gap-2 px-4 py-3 ${wide ? "max-w-7xl" : "max-w-md"}`}>
          <Link href={table ? `/table/${table.number || table._id}` : "/"} className="flex min-w-0 items-center gap-2">
            <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
              <Image
                src={restaurant.logo}
                alt={`${restaurant.name} logo`}
                width={56}
                height={28}
                className="h-7 w-auto object-contain"
              />
            </div>
            <div className="min-w-0 leading-tight">
                <span className="text-lg font-extrabold tracking-tight">
                  {brandLead || RESTAURANT_BRAND.name}<span className="text-ros-accent">{brandRest.length ? ` ${brandRest.join(" ")}` : ""}</span>
              </span>
              <p className="text-[10px] font-medium tracking-wide text-muted-foreground">
                Eat &nbsp;•&nbsp; Play &nbsp;•&nbsp; Enjoy
              </p>
            </div>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            {table && !waiter && <button
              onClick={callWaiter}
              disabled={calling}
              className="flex items-center gap-1.5 rounded-full border border-ros-accent/40 bg-background px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm transition hover:bg-ros-accent/10 disabled:opacity-50"
            >
              <Bell className="size-3.5 text-ros-accent" />
              Call Staff
            </button>}
            <button
              onClick={() => setSearchOpen(true)}
              className="flex size-9 items-center justify-center rounded-full border border-ros-accent/40 bg-background shadow-sm transition hover:bg-ros-accent/10"
              aria-label="Search"
            >
              <Search className="size-4" />
            </button>
            {(waiter || manager) && <button
              onClick={() => setProfileOpen((value) => !value)}
              className="flex size-9 items-center justify-center rounded-full bg-ros-accent text-sm font-bold text-white shadow-sm"
              aria-label={manager ? "Manager profile" : "Staff profile"}
              aria-expanded={profileOpen}
            >
              {((manager?.name || waiter?.name || "").trim()[0] || waiter?.email[0] || "M").toUpperCase()}
            </button>}
          </div>
        </div>
      </header>

      {(waiter || manager) && profileOpen && <div className="fixed right-3 top-16 z-50 w-64 rounded-2xl border bg-background p-4 shadow-xl">
        <p className="truncate text-sm font-bold">{manager?.name || waiter?.name || waiter?.email}</p>
        <p className="text-xs text-muted-foreground">{manager ? "Manager" : "Staff"}</p>
        {(manager || waiter) && <button type="button" onClick={async () => {
          try {
            const result = await authClient.signOut();
            if (result.error) throw new Error();
            window.location.replace("/signin?choice=staff");
          } catch { toast("Could not sign out", "error"); }
        }} className="mt-4 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-destructive hover:bg-muted">
          <LogOut className="size-4" /> Log out
        </button>}
      </div>}

      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/40" onClick={() => setSearchOpen(false)}>
          <div className={`mx-auto mt-16 rounded-b-2xl bg-background p-4 shadow-xl ${wide ? "max-w-7xl" : "max-w-md"}`} onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center gap-2">
              <Search className="size-4 text-muted-foreground" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search menu items..."
                className="flex-1 bg-transparent text-sm outline-none"
              />
              <button onClick={() => setSearchOpen(false)} className="rounded-full p-1 hover:bg-muted">
                <X className="size-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {results.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No items found</p>
              ) : (
                results.map((m) => (
                  <div key={m._id} className="flex items-center gap-3 border-b py-2 last:border-0">
                    <div className="relative size-12 overflow-hidden rounded-lg bg-muted">
                      <MenuImage src={m.image} alt={m.name} sizes="48px" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{m.name}</p>
                      <p className="text-xs text-muted-foreground"><DishPrice dish={m} /></p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
