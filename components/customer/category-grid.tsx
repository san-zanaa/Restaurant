"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Category, MenuItem } from "@/lib/types";

/** Frosted-glass colour washes (light + dark variants cycle across the grid). */
const PALETTE = [
  { wash: "from-[#E9772C]/70 to-[#E9772C]/15", ink: "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]" },
  { wash: "from-[#5B7A3B]/70 to-[#5B7A3B]/15", ink: "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]" },
  { wash: "from-[#F6ECD9]/85 to-[#F6ECD9]/25", ink: "text-[#3B2B23]" },
  { wash: "from-[#B3121B]/70 to-[#B3121B]/15", ink: "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]" },
  { wash: "from-[#7A4E2D]/70 to-[#7A4E2D]/15", ink: "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]" },
  { wash: "from-[#2F6B5F]/70 to-[#2F6B5F]/15", ink: "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]" },
  { wash: "from-[#E4B33B]/75 to-[#E4B33B]/20", ink: "text-[#3B2B23]" },
  { wash: "from-[#7B3F61]/70 to-[#7B3F61]/15", ink: "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]" },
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
      {/* ambient colour blobs behind the glass */}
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
          const cover = items.find((i) => i.categorySlug === cat.slug)?.image;
          return (
            <Link
              key={cat.slug}
              href={`/table/${tableId}/menu?category=${encodeURIComponent(cat.slug)}`}
              className="group relative flex aspect-[5/6] flex-col overflow-hidden rounded-[26px] border border-white/60 bg-white/45 shadow-[0_10px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_40px_rgba(0,0,0,0.14)] active:scale-[0.98] dark:border-white/10 dark:bg-white/10"
            >
              {/* colour wash */}
              <div
                className={`absolute inset-0 bg-gradient-to-br ${palette.wash} opacity-90 dark:opacity-60`}
                aria-hidden
              />
              {/* top gloss */}
              <div
                className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/55 to-transparent dark:from-white/10"
                aria-hidden
              />

              <h3 className={`relative z-10 p-3.5 text-sm leading-snug font-bold ${palette.ink}`}>
                {cat.name}
              </h3>

              {/* dish photo */}
              <div className="relative z-10 mt-auto h-[62%] w-[calc(100%-1.75rem)] self-center overflow-hidden rounded-2xl bg-black/10 shadow-[0_6px_18px_rgba(0,0,0,0.18)] ring-1 ring-white/50">
                {cover && (
                  <Image
                    src={cover}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 640px) 46vw, 220px"
                    className="object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                )}
              </div>

              {/* glass arrow */}
              <span className="absolute bottom-[36%] left-3 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-white/70 shadow-lg backdrop-blur-md transition group-hover:bg-white">
                <ArrowUpRight className="size-4 text-[#1f1410]" />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}