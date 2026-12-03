import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";

export async function updateMenuSignature(body: Record<string, unknown>) {
  const { id, isSignature } = body;
  if (typeof id !== "string" || !ObjectId.isValid(id) || typeof isSignature !== "boolean" ||
      Object.keys(body).some(key => !["id", "isSignature"].includes(key))) {
    return Response.json({ error: "Supply a dish id and a true/false Chef's Signature value." }, { status: 400 });
  }
  const db = await getDb();
  const result = await db.collection("menuItems").updateOne({ _id: new ObjectId(id) }, {
    $set: { isSignature, updatedAt: new Date().toISOString() },
  });
  return result.matchedCount ? Response.json({ ok: true }) : Response.json({ error: "Dish not found" }, { status: 404 });
}
