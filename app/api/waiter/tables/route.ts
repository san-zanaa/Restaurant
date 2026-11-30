import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { requireWaiter } from "@/lib/waiter-auth";

export async function GET() {
  const denied = await requireWaiter();
  if (denied) return denied;
  try {
    const db = await getDb();
    const tables = await db.collection("tables").find({ active: true }, { projection: { number: 1, name: 1 } }).sort({ number: 1 }).toArray();
    return NextResponse.json({ tables: tables.map((table) => ({ id: String(table._id), number: String(table.number), name: String(table.name ?? "") })) });
  } catch {
    return NextResponse.json({ error: "Could not load tables" }, { status: 500 });
  }
}
