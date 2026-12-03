import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { ensureSeed } from "@/lib/seed";
import { requireManager } from "@/lib/manager-auth";
import { updateMenuOffer } from "@/lib/update-menu-offer";
import { updateMenuSignature } from "@/lib/update-menu-signature";
import { defaultOffer } from "@/lib/dish-price";
import { resolveRole } from "@/lib/role-verification";
import { resolveMenuImage } from "@/lib/menu-image";
import { validateMenuDish } from "@/lib/menu-management";

export async function GET() {
  const denied = await requireManager();
  if (denied) return denied;
  try {
    await ensureSeed();
    const db = await getDb();
    const items = await db.collection("menuItems").find({}).sort({ categoryName: 1, name: 1 }).toArray();
    const changes = await db.collection("menuChangeRequests").find({}).sort({ createdAt: -1 }).limit(50).toArray();
    return NextResponse.json({ items: items.map((item) => ({
      _id: String(item._id),
      name: String(item.name ?? ""),
      categoryName: String(item.categoryName ?? "Other"),
      price: Number(item.price ?? 0),
      description: String(item.description ?? ""),
      image: String(item.image ?? ""),
      displayImage: resolveMenuImage(String(item.image ?? "")),
      isAvailable: item.isAvailable !== false,
      isSignature: item.isSignature === true,
      offerActive: item.offerActive === true,
      offerPercent: item.offerPercent ?? defaultOffer.offerPercent,
    })), changes: changes.map((change) => ({
      _id: String(change._id),
      action: String(change.action ?? "update"),
      status: String(change.status ?? "pending"),
      dishName: String(change.values?.name ?? change.dishSnapshot?.name ?? "Dish"),
      createdAt: String(change.createdAt ?? ""),
      reviewedAt: typeof change.reviewedAt === "string" ? change.reviewedAt : null,
      reviewNote: typeof change.reviewNote === "string" ? change.reviewNote : "",
    })) }, { headers: { "Cache-Control": "no-store" } });
  } catch { return NextResponse.json({ error: "Could not load menu" }, { status: 500 }); }
}

export async function POST(request: Request) {
  const denied = await requireManager();
  if (denied) return denied;
  try {
    const body = await request.json() as Record<string, unknown>;
    const dish = validateMenuDish(body);
    if (!dish) return badRequest();
    const now = new Date().toISOString();
    const result = await (await getDb()).collection("menuChangeRequests").insertOne({ action: "create", values: dish, status: "pending", createdAt: now, updatedAt: now });
    return NextResponse.json({ ok: true, approval: "pending", changeId: String(result.insertedId) }, { status: 202 });
  } catch { return NextResponse.json({ error: "Could not add dish" }, { status: 500 }); }
}

export async function PATCH(request: Request) {
  const denied = await requireManager();
  if (denied) return denied;
  try {
    const body = await request.json() as Record<string, unknown> & { id?: unknown; isAvailable?: unknown };
    if (typeof body.id !== "string" || !ObjectId.isValid(body.id)) return badRequest();
    if ("offerActive" in body || "offerPercent" in body) return await updateMenuOffer(body);
    if ("isSignature" in body) return await updateMenuSignature(body);
    const db = await getDb();
    if (typeof body.isAvailable === "boolean" && body.name === undefined) {
      const result = await db.collection("menuItems").updateOne({ _id: new ObjectId(body.id) }, { $set: { isAvailable: body.isAvailable, updatedAt: new Date().toISOString() } });
      return result.matchedCount ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Dish not found" }, { status: 404 });
    }
    const dish = validateMenuDish(body);
    if (!dish) return badRequest();
    const current = await db.collection("menuItems").findOne({ _id: new ObjectId(body.id) }, { projection: { name: 1 } });
    if (!current) return NextResponse.json({ error: "Dish not found" }, { status: 404 });
    const now = new Date().toISOString();
    const result = await db.collection("menuChangeRequests").insertOne({ action: "update", menuItemId: new ObjectId(body.id), dishSnapshot: { name: current.name }, values: dish, status: "pending", createdAt: now, updatedAt: now });
    return NextResponse.json({ ok: true, approval: "pending", changeId: String(result.insertedId) }, { status: 202 });
  } catch { return NextResponse.json({ error: "Could not update dish" }, { status: 500 }); }
}

export async function DELETE(request: Request) {
  const denied = await requireManager();
  if (denied) return denied;
  try {
    const body = await request.json() as { id?: unknown };
    if (typeof body.id !== "string" || !ObjectId.isValid(body.id)) return badRequest();
    const db = await getDb();
    const current = await db.collection("menuItems").findOne({ _id: new ObjectId(body.id) }, { projection: { name: 1, categoryName: 1, price: 1, description: 1, image: 1 } });
    if (!current) return NextResponse.json({ error: "Dish not found" }, { status: 404 });

    const resolution = await resolveRole();
    const isAdmin = resolution.status !== "anonymous" && resolution.status !== "rejected" && resolution.role === "admin";

    if (isAdmin) {
      // Admins delete directly — no approval required.
      await db.collection("menuItems").deleteOne({ _id: new ObjectId(body.id) });
      return NextResponse.json({ ok: true, deleted: true });
    }

    const now = new Date().toISOString();
    const result = await db.collection("menuChangeRequests").insertOne({ action: "delete", menuItemId: new ObjectId(body.id), dishSnapshot: { name: current.name, categoryName: current.categoryName, price: current.price, description: current.description, image: current.image }, status: "pending", createdAt: now, updatedAt: now });
    return NextResponse.json({ ok: true, approval: "pending", changeId: String(result.insertedId) }, { status: 202 });
  } catch { return NextResponse.json({ error: "Could not delete dish" }, { status: 500 }); }
}

function badRequest() { return NextResponse.json({ error: "Enter a name, non-negative price, category, description, and valid image link." }, { status: 400 }); }
