"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Category, MenuItem } from "@/lib/types";

/** Glass tint per category (cycled) + a solid chip colour for the arrow. */
const PALETTE = [
  { wash: "from-[#E9772C]/65 to-[#E9772C]/10", accent: "#E9772C", ink: "text-[#7a3a0c] dark:text-white" },
  { wash: "from-[#5B7A3B]/65 to-[#5B7A3B]/10", accent: "#5B7A3B", ink: "text-[#33481f] dark:text-white" },
  { wash: "from-[#F6ECD9]/90 to-[#F6ECD9]/30", accent: "#B3121B", ink: "text-[#3B2B23]" },
  { wash: "from-[#B3121B]/65 to-[#B3121B]/10", accent: "#B3121B", ink: "text-[#7d0a12] dark:text-white" },
  { wash: "from-[#7A4E2D]/65 to-[#7A4E2D]/10", accent: "#7A4E2D", ink: "text-[#5b3a20] dark:text-white" },
  { wash: "from-[#2F6B5F]/65 to-[#2F6B5F]/10", accent: "#2F6B5F", ink: "text-[#1f4a41] dark:text-white" },
  { wash: "from-[#E4B33B]/70 to-[#E4B33B]/15", accent: "#C99A29", ink: "text-[#3B2B23]" },
  { wash: "from-[#7B3F61]/65 to-[#7B3F61]/10", accent: "#7B3F61", ink: "text-[#5c2f49] dark:text-white" },
];

export function CategoryGrid({
  categories,
  items,
  tableId,
}: {
  categories: Category[];
  items: MenuItem[];
  tableId: string;
}) {
  if (categories.length === 0) return null;

  return (
    <section className="relative mt-7 px-4">
      {/* ambient colour blobs so the glass has something to refract */}
      <div className="pointer-events-none absolute inset-x-0 -top-8 h-56 overflow-hidden" aria-hidden>
        <div className="absolute -left-10 top-0 size-40 rounded-full bg-[#E9772C]/30 blur-3xl" />
        <div className="absolute right-0 top-16 size-44 rounded-full bg-[#5B7A3B]/30 blur-3xl" />
        <div className="absolute left-1/3 top-40 size-36 rounded-full bg-[#E4B33B]/25 blur-3xl" />
      </div>

      <div className="relative mb-3 flex items-center gap-2">
        <span className="h-5 w-1.5 rounded-full bg-ros-accent" />
        <h2 className="text-base font-bold">Explore Categories</h2>
      </div>

      <div className="relative grid grid-cols-2 gap-3 sm:gap-4">
        {categories.map((cat, idx) => {
          const palette = PALETTE[idx % PALETTE.length];
          const catItems = items.filter((i) => i.categorySlug === cat.slug);
          const cover = catItems[0]?.image;

          return (
            <Link
              key={cat.slug}
              href={`/table/${tableId}/menu?category=${encodeURIComponent(cat.slug)}`}
              style={{ animationDelay: `${Math.min(idx, 8) * 70}ms` }}
              className="ros-rise group flex flex-col overflow-hidden rounded-3xl border border-white/60 bg-white/50 shadow-[0_10px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_44px_rgba(0,0,0,0.16)] active:scale-[0.98] dark:border-white/10 dark:bg-white/10"
            >
              {/* photo */}
              <div className="relative aspect-[5/4] w-full overflow-hidden bg-muted sm:aspect-[4/3]">
                {cover && (
                  <Image
                    src={cover}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 640px) 46vw, 160px"
                    className="object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                )}
                {/* colour wash over the photo */}
                <div
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${palette.wash} mix-blend-multiply opacity-70 dark:opacity-60`}
                  aria-hidden
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent"
                  aria-hidden
                />
              </div>

              {/* text + arrow */}
              <div className="flex items-center gap-2 p-3">
                <div className="min-w-0 flex-1">
                  <h3 className={`line-clamp-2 text-[13px] leading-tight font-bold ${palette.ink}`}>
                    {cat.name}
                  </h3>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {catItems.length} {catItems.length === 1 ? "item" : "items"}
                  </p>
                  <span
                    className="mt-1.5 block h-[3px] w-7 rounded-full"
                    style={{ backgroundColor: palette.accent }}
                    aria-hidden
                  />
                </div>

                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-full text-white shadow-md transition-transform duration-300 group-hover:rotate-45"
                  style={{ backgroundColor: palette.accent }}
                >
                  <ArrowUpRight className="size-4" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}