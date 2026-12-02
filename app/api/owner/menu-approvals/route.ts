import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { ObjectId, type Collection, type Document } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { requireOwner } from "@/lib/owner-auth";
import { defaultOffer } from "@/lib/dish-price";
import { slugifyMenuValue, validateMenuDish } from "@/lib/menu-management";

export async function GET() {
  const denied = await requireOwner();
  if (denied) return denied;
  try {
    const requests = await (await getDb()).collection("menuChangeRequests").find({}).sort({ createdAt: -1 }).limit(100).toArray();
    return NextResponse.json({ requests: requests.map((request) => ({
      _id: String(request._id), action: request.action, status: request.status,
      menuItemId: request.menuItemId ? String(request.menuItemId) : null,
      values: request.values ?? null, dishSnapshot: request.dishSnapshot ?? null,
      createdAt: request.createdAt, reviewedAt: request.reviewedAt ?? null,
      reviewNote: request.reviewNote ?? "",
    })) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not load menu approvals" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const denied = await requireOwner();
  if (denied) return denied;
  try {
    const body = await request.json() as { id?: unknown; decision?: unknown; note?: unknown };
    if (typeof body.id !== "string" || !ObjectId.isValid(body.id) || (body.decision !== "approved" && body.decision !== "rejected") || (body.note !== undefined && (typeof body.note !== "string" || body.note.length > 500))) {
      return NextResponse.json({ error: "Invalid approval decision" }, { status: 400 });
    }

    const db = await getDb();
    const requests = db.collection("menuChangeRequests");
    const id = new ObjectId(body.id);
    const reviewNote = typeof body.note === "string" ? body.note.trim() : "";
    const reviewedAt = new Date().toISOString();
    const claim = await requests.updateOne({ _id: id, status: "pending" }, { $set: { status: body.decision === "approved" ? "processing" : "rejected", reviewNote, reviewedAt, updatedAt: reviewedAt } });
    if (!claim.matchedCount) return NextResponse.json({ error: "This request has already been reviewed." }, { status: 409 });
    if (body.decision === "rejected") return NextResponse.json({ ok: true, status: "rejected" });

    const change = await requests.findOne({ _id: id, status: "processing" });
    if (!change) return NextResponse.json({ error: "Approval request not found." }, { status: 404 });
    const menu = db.collection("menuItems");
    if (change.action === "create") {
      const dish = validateMenuDish(change.values);
      if (!dish) return await rejectInvalid(requests, id, reviewedAt);
      const categorySlug = slugifyMenuValue(dish.category);
      const slug = slugifyMenuValue(dish.name);
      const dishId = `${slug}-${randomBytes(3).toString("hex")}`;
      await menu.insertOne({
        id: dishId, slug, name: dish.name, price: dish.price,
        categoryId: categorySlug, categorySlug, categoryName: dish.category,
        description: dish.description, image: dish.image,
        ...defaultOffer, isAvailable: true, isPopular: false, approvalRequestId: String(id),
        createdAt: reviewedAt, updatedAt: reviewedAt,
      });
    } else if (change.action === "update" || change.action === "delete") {
      if (!change.menuItemId || !ObjectId.isValid(String(change.menuItemId))) return await rejectInvalid(requests, id, reviewedAt);
      const menuItemId = new ObjectId(String(change.menuItemId));
      if (change.action === "delete") {
        const result = await menu.deleteOne({ _id: menuItemId });
        if (!result.deletedCount) return await rejectMissing(requests, id, reviewedAt);
      } else {
        const dish = validateMenuDish(change.values);
        if (!dish) return await rejectInvalid(requests, id, reviewedAt);
        const categorySlug = slugifyMenuValue(dish.category);
        const result = await menu.updateOne({ _id: menuItemId }, { $set: {
          name: dish.name, slug: slugifyMenuValue(dish.name), price: dish.price,
          categoryId: categorySlug, categorySlug, categoryName: dish.category,
          description: dish.description, image: dish.image, updatedAt: reviewedAt,
        } });
        if (!result.matchedCount) return await rejectMissing(requests, id, reviewedAt);
      }
    } else {
      return await rejectInvalid(requests, id, reviewedAt);
    }

    await requests.updateOne({ _id: id, status: "processing" }, { $set: { status: "approved", updatedAt: new Date().toISOString() } });
    return NextResponse.json({ ok: true, status: "approved" });
  } catch {
    return NextResponse.json({ error: "Could not review menu change" }, { status: 500 });
  }
}

async function rejectInvalid(requests: Collection<Document>, id: ObjectId, reviewedAt: string) {
  await requests.updateOne({ _id: id, status: "processing" }, { $set: { status: "rejected", reviewNote: "The submitted dish change is invalid.", updatedAt: reviewedAt } });
  return NextResponse.json({ error: "The submitted dish change is invalid." }, { status: 409 });
}

async function rejectMissing(requests: Collection<Document>, id: ObjectId, reviewedAt: string) {
  await requests.updateOne({ _id: id, status: "processing" }, { $set: { status: "rejected", reviewNote: "The dish no longer exists.", updatedAt: reviewedAt } });
  return NextResponse.json({ error: "The dish no longer exists." }, { status: 409 });
}
