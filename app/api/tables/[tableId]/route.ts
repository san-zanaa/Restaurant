import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { ensureSeed } from "@/lib/seed";
import { ObjectId, type Document } from "mongodb";

export async function GET(_req: Request, { params }: { params: Promise<{ tableId: string }> }) {
  try {
    await ensureSeed();
    const { tableId } = await params;
    const db = await getDb();
    let table: Document | null = null;
    if (ObjectId.isValid(tableId)) {
      table = await db.collection("tables").findOne({ _id: new ObjectId(tableId) });
    }
    if (!table) {
      table = await db.collection("tables").findOne({ number: tableId, active: true });
    }
    if (!table || !table.active) {
      return NextResponse.json({ error: "Table not found" }, { status: 404 });
    }
    return NextResponse.json({ table: { ...table, _id: String(table._id) } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
