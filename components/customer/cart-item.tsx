"use client";

import { useState } from "react";
import { MessageSquare } from "lucide-react";
import { MenuImage } from "@/components/customer/menu-image";
import { useCart } from "@/components/customer/cart-context";
import { QuantityControl } from "@/components/customer/quantity-control";
import { ItemNoteEditor } from "@/components/customer/item-note-editor";
import { formatPrice } from "@/lib/format";
import { dishPrice } from "@/lib/dish-price";
import { DishPrice } from "@/components/customer/dish-price";
import type { CartEntry } from "@/lib/types";

export function CartItem({ entry }: { entry: CartEntry }) {
  const { setQuantity, setNote } = useCart();
  const [noteOpen, setNoteOpen] = useState(false);
  const item = entry.menuItem;
  return (
    <>
      <div className="flex gap-3 rounded-2xl border bg-card p-3 shadow-sm">
        <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-muted">
          <MenuImage src={item.image} alt={item.name} sizes="96px" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold">{item.name}</h3>
            <p className="text-xs text-muted-foreground"><DishPrice dish={item} /> each</p>
            {entry.note && <p className="mt-1 line-clamp-2 text-xs italic text-muted-foreground">Note: {entry.note}</p>}
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-sm font-bold">{formatPrice(dishPrice(item) * entry.quantity)}</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setNoteOpen(true)}
                className="flex size-7 items-center justify-center rounded-full border hover:bg-muted"
                aria-label="Edit note"
              >
                <MessageSquare className="size-3.5" />
              </button>
              <QuantityControl
                value={entry.quantity}
                onDecrement={() => setQuantity(item._id, entry.quantity - 1)}
                onIncrement={() => setQuantity(item._id, entry.quantity + 1)}
                size="md"
              />
            </div>
          </div>
        </div>
      </div>
      {noteOpen && (
        <ItemNoteEditor
          open={noteOpen}
          value={entry.note}
          onClose={() => setNoteOpen(false)}
          onSave={(n) => setNote(item._id, n)}
        />
      )}
    </>
  );
}
