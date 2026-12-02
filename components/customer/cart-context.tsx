"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { dishPrice } from "@/lib/dish-price";
import type { CartEntry, MenuItem, Order, TableInfo } from "@/lib/types";

type CartContextValue = {
  table: TableInfo | null;
  items: CartEntry[];
  addItem: (item: MenuItem) => void;
  setQuantity: (id: string, qty: number) => void;
  setNote: (id: string, note: string) => void;
  removeItem: (id: string) => void;
  clear: () => void;
  totalCount: number;
  subtotal: number;
  order: Order | null;
  orders: Order[];
  setOrder: (order: Order | null) => void;
  submissionId: string;
  resetSubmission: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ table, children }: { table: TableInfo | null; children: React.ReactNode }) {
  const [items, setItems] = useState<CartEntry[]>([]);
  const [order, setOrderState] = useState<Order | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [submissionId, setSubmissionId] = useState(() => crypto.randomUUID());

  const setOrder = useCallback((nextOrder: Order | null) => {
    setOrderState(nextOrder);
    if (!nextOrder) return;
    setOrders((previous) => {
      const index = previous.findIndex((savedOrder) => savedOrder._id === nextOrder._id);
      if (index < 0) return [...previous, nextOrder];
      return previous.map((savedOrder) => savedOrder._id === nextOrder._id ? nextOrder : savedOrder);
    });
  }, []);

  const addItem = (item: MenuItem) => {
    setItems((prev) => {
      const idx = prev.findIndex((e) => e.menuItem._id === item._id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { menuItem: item, quantity: 1, note: "" }];
    });
  };

  const setQuantity = (id: string, qty: number) => {
    setItems((prev) => {
      if (qty <= 0) return prev.filter((e) => e.menuItem._id !== id);
      return prev.map((e) => (e.menuItem._id === id ? { ...e, quantity: qty } : e));
    });
  };

  const setNote = (id: string, note: string) => {
    setItems((prev) => prev.map((e) => (e.menuItem._id === id ? { ...e, note } : e)));
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((e) => e.menuItem._id !== id));
  };

  const clear = () => setItems([]);

  const resetSubmission = () => setSubmissionId(crypto.randomUUID());

  const hasItems = items.length > 0;
  useEffect(() => {
    if (!hasItems) return;
    const controller = new AbortController();
    let latest = 0;
    async function refreshPrices() {
      if (document.visibilityState !== "visible") return;
      const version = ++latest;
      try {
        const response = await fetch("/api/menu", { cache: "no-store", signal: controller.signal });
        if (!response.ok) return;
        const { items: menu }: { items: MenuItem[] } = await response.json();
        if (controller.signal.aborted || version !== latest) return;
        const byId = new Map(menu.map(dish => [dish._id, dish]));
        setItems(entries => entries.map(entry => {
          const menuItem = byId.get(entry.menuItem._id);
          return menuItem ? { ...entry, menuItem } : entry;
        }));
      } catch { /* Keep the last known prices if the menu is unavailable. */ }
    }
    void refreshPrices();
    const timer = window.setInterval(refreshPrices, 12_000);
    window.addEventListener("focus", refreshPrices);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshPrices);
    };
  }, [hasItems]);

  const totalCount = items.reduce((s, e) => s + e.quantity, 0);
  const subtotal = items.reduce((s, e) => s + dishPrice(e.menuItem) * e.quantity, 0);

  const value = useMemo<CartContextValue>(
    () => ({
      table,
      items,
      addItem,
      setQuantity,
      setNote,
      removeItem,
      clear,
      totalCount,
      subtotal,
      order,
      orders,
      setOrder,
      submissionId,
      resetSubmission,
    }),
    [table, items, totalCount, subtotal, order, orders, submissionId, setOrder]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
