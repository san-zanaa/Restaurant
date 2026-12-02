"use client";

import { Plus, Star } from "lucide-react";
import { MenuImage } from "@/components/customer/menu-image";
import { useCart } from "@/components/customer/cart-context";
import { DishPrice } from "@/components/customer/dish-price";
import type { MenuItem } from "@/lib/types";

export function FeaturedCarousel({ items }: { items: MenuItem[] }) {
  const { items: cart, addItem, setQuantity } = useCart();

  if (items.length === 0) return null;

  return (
    <div className="mt-7">
      <div className="mb-3 flex items-center gap-2 px-4">
        <span className="h-5 w-1.5 rounded-full bg-ros-accent" />
        <h2 className="text-base font-bold">Chef&apos;s Signature</h2>
        <span className="rounded-full bg-[#fff3d6] px-2 py-0.5 text-[10px] font-bold text-ros-accent dark:bg-white/10">
          FEATURED
        </span>
      </div>

      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((item) => {
          const entry = cart.find((e) => e.menuItem._id === item._id);
          const qty = entry?.quantity ?? 0;
          return (
            <div
              key={item._id}
              className="group w-44 shrink-0 snap-start overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[0_2px_10px_rgba(0,0,0,0.05)] transition hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="relative h-28 w-full overflow-hidden bg-muted">
                <MenuImage src={item.image} alt={item.name} sizes="176px" className="object-cover transition-transform duration-500 group-hover:scale-110" />
                {!item.isAvailable && <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-[10px] font-bold text-white">SOLD OUT</span>}
                <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[9px] font-bold text-white backdrop-blur-sm">
                  <Star className="size-2.5 fill-yellow-400 text-yellow-400" /> Signature
                </span>
              </div>
              <div className="p-3">
                <h3 className="truncate text-sm font-semibold">{item.name}</h3>
                <p className="mt-0.5 line-clamp-2 h-8 text-[11px] leading-tight text-muted-foreground">
                  {item.description}
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-sm font-extrabold text-ros-accent"><DishPrice dish={item} /></span>
                  {qty === 0 ? (
                    <button
                      onClick={() => addItem(item)}
                      disabled={!item.isAvailable}
                      className="flex size-7 items-center justify-center rounded-full bg-ros-accent text-white shadow-md shadow-ros-accent/30 transition hover:scale-105 active:scale-95 disabled:opacity-40"
                      aria-label={`Add ${item.name}`}
                    >
                      <Plus className="size-4" />
                    </button>
                  ) : (
                    <div className="flex items-center gap-1 rounded-full border bg-background px-1.5 py-0.5 text-xs">
                      <button
                        onClick={() => setQuantity(item._id, qty - 1)}
                        className="px-1 font-bold text-ros-accent"
                        aria-label="Decrease"
                      >
                        −
                      </button>
                      <span className="min-w-4 text-center font-semibold">{qty}</span>
                      <button
                        onClick={() => setQuantity(item._id, qty + 1)}
                        disabled={!item.isAvailable}
                        className="px-1 font-bold text-ros-accent"
                        aria-label="Increase"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
