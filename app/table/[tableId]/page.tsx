"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Utensils } from "lucide-react";
import { useCart } from "@/components/customer/cart-context";
import { HeroOfferBanner } from "@/components/customer/hero-offer-banner";
import { WifiInformation } from "@/components/customer/wifi-information";
import { CategoryGrid } from "@/components/customer/category-grid";
import { FeaturedCarousel } from "@/components/customer/featured-carousel";
import type { Category, MenuItem } from "@/lib/types";

export default function CustomerHomePage() {
  const { table } = useCart();
  const tableId = table ? table.number || table._id : "";

  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/menu")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setItems(d.items || []);
        setCategories(d.categories || []);
      })
      .catch(() => setError("Failed to load menu"))
      .finally(() => setLoading(false));
  }, []);

  const featured = useMemo(() => {
    const flagged = items.filter((i) => i.featured || i.isPopular);
    return (flagged.length > 0 ? flagged : items.slice(0, 10)).slice(0, 10);
  }, [items]);

  if (!table) return null;

  return (
    <div className="pb-4">
      <HeroOfferBanner items={items} tableId={tableId} />

      <WifiInformation />

      {loading && (
        <div className="flex flex-col items-center gap-3 px-4 py-14 text-sm text-muted-foreground">
          <Utensils className="size-6 animate-pulse text-ros-accent" />
          Preparing your menu…
        </div>
      )}

      {error && (
        <div className="mx-4 mt-8 rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-center">
          <p className="text-sm font-medium text-destructive">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-3 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Category blocks */}
          <CategoryGrid categories={categories} items={items} tableId={tableId} />

          {/* Featured / signature items only — no full menu list here */}
          <FeaturedCarousel items={featured} />

          <div className="px-4 pt-7">
            <Link
              href={`/table/${tableId}/menu`}
              className="flex items-center justify-center gap-2 rounded-2xl bg-ros-accent py-3.5 text-sm font-bold text-white shadow-lg shadow-ros-accent/30 transition hover:brightness-105 active:scale-[0.98]"
            >
              Browse Full Menu <ArrowRight className="size-4" />
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
