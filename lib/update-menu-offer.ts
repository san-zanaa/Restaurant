import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { validOfferPercent } from "@/lib/dish-price";

export async function updateMenuOffer(body: Record<string, unknown>) {
  const { id, offerActive, offerPercent } = body;
  if (typeof id !== "string" || !ObjectId.isValid(id) || typeof offerActive !== "boolean" ||
      !validOfferPercent(offerPercent) || Object.keys(body).some(key => !["id", "offerActive", "offerPercent"].includes(key))) {
    return Response.json({ error: "Supply a dish, an offer switch value and a percentage from 1 to 90." }, { status: 400 });
  }
  const db = await getDb();
  const result = await db.collection("menuItems").updateOne({ _id: new ObjectId(id) }, {
    $set: { offerActive, offerPercent, updatedAt: new Date().toISOString() },
  });
  return result.matchedCount ? Response.json({ ok: true }) : Response.json({ error: "Dish not found" }, { status: 404 });
}
