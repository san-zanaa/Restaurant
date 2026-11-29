"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type { CartEntry, MenuItem, Order, TableInfo } from "@/lib/types";

type CartContextValue = {
  table: TableInfo;
  items: CartEntry[];
  addItem: (item: MenuItem) => void;
  setQuantity: (id: string, qty: number) => void;
  setNote: (id: string, note: string) => void;
  removeItem: (id: string) => void;
  clear: () => void;
  totalCount: number;
  subtotal: number;
  order: Order | null;
  setOrder: (order: Order | null) => void;
  submissionId: string;
  resetSubmission: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ table, children }: { table: TableInfo; children: React.ReactNode }) {
  const [items, setItems] = useState<CartEntry[]>([]);
  const [order, setOrder] = useState<Order | null>(null);
  const [submissionId, setSubmissionId] = useState(() => crypto.randomUUID());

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

  const totalCount = items.reduce((s, e) => s + e.quantity, 0);
  const subtotal = items.reduce((s, e) => s + e.menuItem.price * e.quantity, 0);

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
      setOrder,
      submissionId,
      resetSubmission,
    }),
    [table, items, totalCount, subtotal, order, submissionId]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}