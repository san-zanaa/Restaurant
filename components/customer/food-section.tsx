"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { FoodCard } from "@/components/customer/food-card";
import type { MenuItem } from "@/lib/types";

export function FoodSection({
  title,
  items,
  initial = 4,
  subtitle,
}: {
  title: string;
  items: MenuItem[];
  initial?: number;
  subtitle?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? items : items.slice(0, initial);

  if (items.length === 0) return null;

  return (
    <section className="mt-7 px-4">
      <div className="mb-3 flex items-end justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-5 w-1.5 rounded-full bg-ros-accent" />
          <div>
            <h2 className="text-base font-bold leading-tight">{title}</h2>
            {subtitle && <p className="text-[11px] text-muted-foreground">{subtitle}</p>}
          </div>
        </div>
        {items.length > initial && (
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-0.5 rounded-full border border-border/70 bg-background/70 px-3 py-1 text-xs font-semibold text-ros-accent transition hover:bg-ros-accent/10"
          >
            {expanded ? "Less" : `View More (${items.length})`}
            {expanded ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3">
        {shown.map((item) => (
          <FoodCard key={item._id} item={item} />
        ))}
      </div>
    </section>
  );
}