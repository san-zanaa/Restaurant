import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { requireWaiter } from "@/lib/waiter-auth";

export async function GET() {
  const denied = await requireWaiter();
  if (denied) return denied;
  try {
    const db = await getDb();
    const requests = await db.collection("serviceRequests")
      .find({ status: "open" }, { projection: { tableId: 1, tableNumber: 1, type: 1, createdAt: 1 } })
      .sort({ createdAt: 1 }).toArray();
    return NextResponse.json({ requests: requests.map((request) => ({ ...request, _id: String(request._id) })) });
  } catch {
    return NextResponse.json({ error: "Could not load calls" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json() as { tableId?: unknown; type?: unknown };
    if (typeof body.tableId !== "string" || !ObjectId.isValid(body.tableId)) {
      return NextResponse.json({ error: "Invalid table" }, { status: 400 });
    }
    const db = await getDb();
    const table = await db.collection("tables").findOne({ _id: new ObjectId(body.tableId), active: true }, { projection: { number: 1 } });
    if (!table) return NextResponse.json({ error: "Table not found" }, { status: 404 });
    const doc = {
      tableId: String(table._id),
      tableNumber: String(table.number),
      type: "waiter",
      status: "open",
      createdAt: new Date().toISOString(),
    };
    const r = await db.collection("serviceRequests").insertOne(doc);
    return NextResponse.json({ ok: true, id: r.insertedId.toString() });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const denied = await requireWaiter();
  if (denied) return denied;
  try {
    const body = await req.json() as { id?: unknown };
    if (typeof body.id !== "string" || !ObjectId.isValid(body.id)) {
      return NextResponse.json({ error: "Invalid request id" }, { status: 400 });
    }
    const db = await getDb();
    const result = await db.collection("serviceRequests").updateOne(
      { _id: new ObjectId(body.id), status: "open" },
      { $set: { status: "completed", completedAt: new Date().toISOString() } },
    );
    if (!result.matchedCount) return NextResponse.json({ error: "Open call not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not complete call" }, { status: 500 });
  }
}
