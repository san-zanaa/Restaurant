import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { ensureSeed } from "@/lib/seed";
import { resolveMenuImage } from "@/lib/menu-image";
import type { Category, MenuItem } from "@/lib/types";

export const revalidate = 0;

export async function GET() {
  try {
    await ensureSeed();
    const db = await getDb();
    const raw = await db.collection("menuItems").find({}).toArray();

    const items: MenuItem[] = raw.map((doc) => ({
      _id: String(doc._id),
      id: String(doc.id ?? doc._id),
      name: String(doc.name ?? ""),
      slug: String(doc.slug ?? ""),
      categoryId: String(doc.categoryId ?? ""),
      categoryName: String(doc.categoryName ?? doc.categorySlug ?? "Menu"),
      categorySlug: String(doc.categorySlug ?? doc.categoryId ?? "menu"),
      description: String(doc.description ?? ""),
      price: Number(doc.price ?? 0),
      image: resolveMenuImage(String(doc.image ?? "")),
      isAvailable: doc.isAvailable !== false,
      isSignature: doc.isSignature === true,
      offerActive: doc.offerActive === true,
      offerPercent: doc.offerPercent,
      isPopular: doc.isPopular === true,
      featured: doc.featured === true || doc.isPopular === true,
      preparationTime: doc.preparationTime != null ? Number(doc.preparationTime) : undefined,
    }));

    const seen = new Map<string, Category>();
    for (const it of items) {
      if (!seen.has(it.categorySlug)) {
        seen.set(it.categorySlug, {
          id: it.categoryId || it.categorySlug,
          name: it.categoryName,
          slug: it.categorySlug,
        });
      }
    }

    return NextResponse.json({ items, categories: Array.from(seen.values()) });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
