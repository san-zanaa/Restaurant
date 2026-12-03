"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Utensils } from "lucide-react";
import { HeroOfferBanner } from "@/components/customer/hero-offer-banner";
import { WifiInformation } from "@/components/customer/wifi-information";
import { CategoryShortcuts } from "@/components/customer/category-shortcuts";
import { FoodSection } from "@/components/customer/food-section";
import { FeaturedCarousel } from "@/components/customer/featured-carousel";
import { useCart } from "@/components/customer/cart-context";
import type { Category, MenuItem } from "@/lib/types";

function MenuContent() {
  const { table } = useCart();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const paramCategory = searchParams.get("category");
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const active = categories.find((category) => category.slug === paramCategory)?.slug ?? "All";
  const tableId = table ? table.number || table._id : undefined;

  function selectCategory(slug: string) {
    const url = new URL(window.location.href);
    if (slug === "All") url.searchParams.delete("category");
    else url.searchParams.set("category", slug);
    window.history.replaceState(null, "", url);
  }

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

  useEffect(() => {
    const refreshAvailability = () => {
      if (document.visibilityState !== "visible") return;
      void fetch("/api/menu", { cache: "no-store" })
        .then((r) => r.ok ? r.json() : Promise.reject())
        .then((data) => setItems(data.items || []))
        .catch(() => {});
    };
    const poll = window.setInterval(refreshAvailability, 12_000);
    window.addEventListener("focus", refreshAvailability);
    return () => {
      window.clearInterval(poll);
      window.removeEventListener("focus", refreshAvailability);
    };
  }, []);

  const popular = useMemo(() => items.filter((i) => i.isPopular), [items]);
  const signature = useMemo(() => items.filter((i) => i.isSignature), [items]);
  const filteredCategories = active === "All" ? categories : categories.filter((c) => c.slug === active);

  return (
    <div className="pb-4">
      <HeroOfferBanner items={items} tableId={tableId} href={pathname?.startsWith("/waiter") ? "/waiter" : pathname?.startsWith("/manager") ? "/manager/menu" : undefined} />
      <WifiInformation />
      <CategoryShortcuts categories={categories} active={active} onChange={selectCategory} />
      {loading && (
        <div className="flex flex-col items-center gap-3 px-4 py-14 text-sm text-muted-foreground">
          <Utensils className="size-6 animate-pulse text-ros-accent" />
          Loading menu…
        </div>
      )}
      {error && (
        <div className="mx-4 mt-8 rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-center">
          <p className="text-sm font-medium text-destructive">{error}</p>
          <button onClick={() => window.location.reload()} className="mt-3 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground">
            Try again
          </button>
        </div>
      )}
      {!loading && !error && (
        <>
          {signature.length > 0 && <FeaturedCarousel items={signature} />}
          {active === "All" && popular.length > 0 && <FoodSection title="Popular Items" items={popular} initial={4} />}
          {filteredCategories.map((cat) => (
            <FoodSection key={cat.slug} title={cat.name} items={items.filter((i) => i.categorySlug === cat.slug)} initial={6} />
          ))}
        </>
      )}
    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense fallback={<div className="flex flex-col items-center gap-3 px-4 py-14 text-sm text-muted-foreground"><Utensils className="size-6 animate-pulse text-ros-accent" />Loading menu…</div>}>
      <MenuContent />
    </Suspense>
  );
}
