"use client";

import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

export function CategoryShortcuts({
  categories,
  active,
  onChange,
}: {
  categories: Category[];
  active: string;
  onChange: (slug: string) => void;
}) {
  const chips: Category[] = [{ id: "all", name: "All", slug: "All" }, ...categories];

  return (
    <div className="mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {chips.map((c) => {
        const isActive = active === c.slug;
        return (
          <button
            key={c.slug}
            onClick={() => onChange(c.slug)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-2 text-sm font-medium whitespace-nowrap transition-all duration-200 active:scale-95",
              isActive
                ? "border-transparent bg-ros-accent text-white shadow-md shadow-ros-accent/30"
                : "border-border bg-background/70 text-foreground hover:border-ros-accent/40 hover:bg-ros-accent/10"
            )}
          >
            {c.name}
          </button>
        );
      })}
    </div>
  );
}