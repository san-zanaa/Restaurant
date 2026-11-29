"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Category, MenuItem } from "@/lib/types";

/** Colour-block palette (light / dark variants cycle across the grid). */
const PALETTE = [
  { light: "bg-[#E9772C]", dark: "dark:bg-[#C9631F]", ink: "text-white" },
  { light: "bg-[#5B7A3B]", dark: "dark:bg-[#4A6531]", ink: "text-white" },
  { light: "bg-[#F6ECD9]", dark: "dark:bg-[#3B2B23]", ink: "text-[#3B2B23] dark:text-[#F6ECD9]" },
  { light: "bg-[#B3121B]", dark: "dark:bg-[#8E0E16]", ink: "text-white" },
  { light: "bg-[#7A4E2D]", dark: "dark:bg-[#63401F]", ink: "text-white" },
  { light: "bg-[#2F6B5F]", dark: "dark:bg-[#26574E]", ink: "text-white" },
  { light: "bg-[#E4B33B]", dark: "dark:bg-[#C99A29]", ink: "text-[#3B2B23]" },
  { light: "bg-[#7B3F61]", dark: "dark:bg-[#643350]", ink: "text-white" },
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
    <section className="mt-6 px-4">
      <div className="mb-3 flex items-center gap-2">
        <span className="h-5 w-1.5 rounded-full bg-ros-accent" />
        <h2 className="text-base font-bold">Explore Categories</h2>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {categories.map((cat, idx) => {
          const palette = PALETTE[idx % PALETTE.length];
          const cover = items.find((i) => i.categorySlug === cat.slug)?.image;
          return (
            <Link
              key={cat.slug}
              href={`/table/${tableId}/menu?category=${encodeURIComponent(cat.slug)}`}
              className={`group relative flex aspect-[5/6] flex-col overflow-hidden rounded-3xl p-3.5 shadow-[0_4px_14px_rgba(0,0,0,0.08)] transition-transform duration-200 hover:-translate-y-1 active:scale-[0.98] ${palette.light} ${palette.dark}`}
            >
              <h3 className={`relative z-10 text-sm font-bold leading-snug ${palette.ink}`}>
                {cat.name}
              </h3>

              {/* dish photo */}
              <div className="relative mt-auto h-[64%] w-full overflow-hidden rounded-2xl bg-black/10">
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

              {/* arrow */}
              <span className="absolute bottom-[34%] left-3 z-10 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 shadow-md transition group-hover:bg-white">
                <ArrowUpRight className="size-4 text-[#1f1410]" />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}