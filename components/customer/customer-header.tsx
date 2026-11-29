"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Bell, Search, X } from "lucide-react";

import { useToast } from "@/components/customer/toast-provider";
import { formatPrice } from "@/lib/format";
import type { MenuItem } from "@/lib/types";

export function CustomerHeader({ table }: { table: { _id: string; number: string } }) {
  const { toast } = useToast();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [calling, setCalling] = useState(false);

  useEffect(() => {
    fetch("/api/menu")
      .then((r) => r.json())
      .then((d) => setMenu(d.items || []))
      .catch(() => {});
  }, []);

  const callWaiter = async () => {
    if (calling) return;
    setCalling(true);
    try {
      const res = await fetch("/api/service-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId: table._id, tableNumber: table.number, type: "waiter" }),
      });
      if (res.ok) toast("Waiter has been called", "success");
      else toast("Could not call waiter", "error");
    } catch {
      toast("Could not call waiter", "error");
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
        <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-4 py-3">
          <Link href={`/table/${table.number || table._id}`} className="flex min-w-0 items-center gap-2">
            <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
              <Image
                src="/assets/Chef Hat Cutlery Emblem.png"
                alt="RestaurantOS logo"
                width={56}
                height={28}
                className="h-7 w-auto object-contain"
              />
            </div>
            <div className="min-w-0 leading-tight">
              <span className="text-lg font-extrabold tracking-tight">
                Foodie<span className="text-ros-accent">Hub</span>
              </span>
              <p className="text-[10px] font-medium tracking-wide text-muted-foreground">
                Eat &nbsp;•&nbsp; Play &nbsp;•&nbsp; Enjoy
              </p>
            </div>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={callWaiter}
              disabled={calling}
              className="flex items-center gap-1.5 rounded-full border border-ros-accent/40 bg-background px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm transition hover:bg-ros-accent/10 disabled:opacity-50"
            >
              <Bell className="size-3.5 text-ros-accent" />
              Call Waiter
            </button>
            <button
              onClick={() => setSearchOpen(true)}
              className="flex size-9 items-center justify-center rounded-full border border-ros-accent/40 bg-background shadow-sm transition hover:bg-ros-accent/10"
              aria-label="Search"
            >
              <Search className="size-4" />
            </button>
          </div>
        </div>
      </header>

      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/40" onClick={() => setSearchOpen(false)}>
          <div className="mx-auto mt-16 max-w-md rounded-b-2xl bg-background p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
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
                      <Image src={m.image} alt={m.name} fill className="object-cover" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{m.name}</p>
                      <p className="text-xs text-muted-foreground">{formatPrice(m.price)}</p>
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