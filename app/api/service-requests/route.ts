import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const db = await getDb();
    const doc = {
      tableId: body.tableId,
      tableNumber: body.tableNumber,
      type: body.type || "waiter",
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