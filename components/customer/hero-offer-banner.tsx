"use client";

import { useState } from "react";
import Image from "next/image";
import { hasOffer } from "@/lib/dish-price";
import type { MenuItem } from "@/lib/types";
import { MenuImage } from "@/components/customer/menu-image";
import { FoodCard } from "@/components/customer/food-card";
import { DishPrice } from "@/components/customer/dish-price";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import Link from "next/link";

export function HeroOfferBanner({ items, tableId, href: explicitHref }: { items: MenuItem[]; tableId?: string; href?: string }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const offers = items.filter(hasOffer);
  const selected = offers.find(item => item._id === selectedId);
  const href = explicitHref ?? (tableId ? `/table/${tableId}/menu` : "/");
  if (offers.length) {
    return (
      <section aria-label="Dish offers" className="mx-4 mt-4">
        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto rounded-[28px]">
          {offers.map(item => (
            <button key={item._id} type="button" onClick={() => setSelectedId(item._id)}
              aria-label={`Open ${item.name}, ${item.offerPercent}% off`}
              className="relative aspect-[1670/941] w-full shrink-0 snap-center overflow-hidden rounded-[28px] bg-muted text-left">
              <MenuImage src={item.image} alt="" sizes="(max-width: 768px) 100vw, 448px" />
              <span className="absolute inset-0 flex flex-col justify-center gap-2 bg-gradient-to-r from-black/85 to-black/30 px-5 text-white">
                <span className="text-sm font-bold">{item.offerPercent}% off</span>
                <strong className="text-2xl">{item.name}</strong>
                <DishPrice dish={item} />
              </span>
            </button>
          ))}
        </div>
        <Sheet open={Boolean(selected)} onOpenChange={open => { if (!open) setSelectedId(null); }}>
          <SheetContent side="bottom" className="p-4">
            <SheetHeader><SheetTitle>{selected?.name}</SheetTitle></SheetHeader>
            {selected && <FoodCard item={selected} />}
          </SheetContent>
        </Sheet>
      </section>
    );
  }

  return (
    <div className="mx-4 mt-4">
      <Link
        href={href}
        className="group relative block overflow-hidden rounded-[28px] shadow-[0_18px_45px_rgba(0,0,0,0.22)] ring-1 ring-black/5"
      >
        <div className="relative aspect-[1670/941] w-full overflow-hidden bg-[#1f1410]">
          <Image
            src="/assets/banner.png"
            alt="Flat 40% off on your first order"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 448px"
            className="ros-kenburns object-cover"
          />
        </div>

        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-transparent"
          aria-hidden
        />

        <span
          className="ros-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
          aria-hidden
        />

        <div className="absolute inset-0 flex flex-col justify-center gap-1.5 px-5 sm:px-6">
          <span className="w-fit rounded-full border border-white/40 bg-white/20 px-3 py-1 text-[9px] font-bold tracking-[0.18em] text-white uppercase backdrop-blur-md">
            Special Offer
          </span>

          <h2 className="text-[26px] leading-none font-extrabold text-white drop-shadow-sm sm:text-4xl">
            Flat <span className="text-[#ffd93d]">40% OFF</span>
          </h2>

          <p className="text-[13px] font-medium text-white/90 sm:text-base">On Your First Order</p>

          <span className="mt-1.5 w-fit rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#7d0a12] shadow-lg transition duration-300 group-hover:scale-105 group-hover:shadow-xl sm:text-sm">
            Order Now
          </span>
        </div>
      </Link>
    </div>
  );
}
