"use client";

import { Plus, Clock } from "lucide-react";
import { MenuImage } from "@/components/customer/menu-image";
import { useCart } from "@/components/customer/cart-context";
import { QuantityControl } from "@/components/customer/quantity-control";
import { DishPrice } from "@/components/customer/dish-price";
import type { MenuItem } from "@/lib/types";

export function FoodCard({ item }: { item: MenuItem }) {
  const { items, addItem, setQuantity } = useCart();
  const entry = items.find((e) => e.menuItem._id === item._id);
  const qty = entry?.quantity ?? 0;

  return (
    <div className="group flex gap-3 rounded-2xl border border-border/70 bg-card/90 p-3 shadow-[0_2px_10px_rgba(0,0,0,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-muted">
        <MenuImage src={item.image} alt={item.name} sizes="96px" className="object-cover transition-transform duration-300 group-hover:scale-105" />
        {!item.isAvailable && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-[10px] font-bold text-white">
            SOLD OUT
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-sm font-semibold">{item.name}</h3>
            {(item.isPopular || item.isSignature) && (
              <span className="flex shrink-0 items-center gap-1">
                {item.isSignature && (
                  <span className="rounded-full bg-gradient-to-r from-[#f6d271] to-[#e2a33f] px-1.5 py-0.5 text-[9px] font-bold text-[#3b2b23] shadow-sm">
                    Chef&apos;s Signature
                  </span>
                )}
                {item.isPopular && (
                  <span className="shrink-0 rounded-full bg-[#fff3d6] px-1.5 py-0.5 text-[9px] font-bold text-ros-accent dark:bg-white/10">
                    POPULAR
                  </span>
                )}
              </span>
            )}
          </div>
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
        </div>

        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-extrabold text-ros-accent"><DishPrice dish={item} /></span>
            {item.preparationTime ? (
              <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                <Clock className="size-3" />
                {item.preparationTime}m
              </span>
            ) : null}
          </div>

          {qty === 0 ? (
            <button
              onClick={() => addItem(item)}
              disabled={!item.isAvailable}
              className="flex size-8 items-center justify-center rounded-full bg-ros-accent text-white shadow-md shadow-ros-accent/30 transition hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label={`Add ${item.name}`}
            >
              <Plus className="size-4" />
            </button>
          ) : (
            <QuantityControl
              value={qty}
              onDecrement={() => setQuantity(item._id, qty - 1)}
              onIncrement={() => setQuantity(item._id, qty + 1)}
              incrementDisabled={!item.isAvailable}
              size="sm"
            />
          )}
        </div>
      </div>
    </div>
  );
}
