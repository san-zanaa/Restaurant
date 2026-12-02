import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { isManagerRequest } from "@/lib/manager-auth";
import { requireWaiter } from "@/lib/waiter-auth";
import { auth } from "@/lib/auth";

export async function POST(req: Request) {
  const denied = await isManagerRequest() ? null : await requireWaiter();
  if (denied) return denied;
  try {
    const body = await req.json() as { tableId?: unknown; code?: unknown };
    if (typeof body.tableId !== "string" || !ObjectId.isValid(body.tableId) || typeof body.code !== "string" || !/^\d{6}$/.test(body.code)) {
      return NextResponse.json({ error: "Select a table and enter its six-digit code" }, { status: 400 });
    }
    const db = await getDb();
    const session = await auth.api.getSession({ query: { disableCookieCache: true }, headers: req.headers });
    const table = await db.collection("tables").findOne({ _id: new ObjectId(body.tableId), active: true }, { projection: { number: 1 } });
    if (!table) return NextResponse.json({ error: "Table not found" }, { status: 404 });
    const now = new Date().toISOString();
    const result = await db.collection("orders").findOneAndUpdate(
      { tableId: String(table._id), confirmationCode: body.code, status: "pending_approval" },
      { $set: { status: "confirmed", confirmedAt: now, updatedAt: now, ...(session?.user.id ? { confirmedBy: session.user.id } : {}) } },
      { returnDocument: "after", projection: { _id: 1, tableNumber: 1, status: 1 } },
    );
    if (!result) return NextResponse.json({ error: "That code is invalid for the selected table or the order is no longer pending" }, { status: 400 });
    return NextResponse.json({ ok: true, order: { id: String(result._id), tableNumber: String(table.number), status: result.status } });
  } catch {
    return NextResponse.json({ error: "Could not confirm order" }, { status: 500 });
  }
}
