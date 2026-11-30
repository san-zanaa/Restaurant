import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { ensureSeed } from "@/lib/seed";
import { requireManager } from "@/lib/manager-auth";

export async function GET() {
  const denied = await requireManager();
  if (denied) return denied;
  try {
    await ensureSeed();
    const tables = await (await getDb()).collection("tables").find({}).sort({ number: 1 }).toArray();
    return NextResponse.json({ tables: tables.map((t) => ({ _id: String(t._id), number: String(t.number), name: String(t.name ?? `Table ${t.number}`), active: t.active !== false })) });
  } catch { return NextResponse.json({ error: "Could not load tables" }, { status: 500 }); }
}

export async function POST(request: Request) {
  const denied = await requireManager();
  if (denied) return denied;
  try {
    const body = await request.json() as { number?: unknown; name?: unknown };
    const number = typeof body.number === "string" ? body.number.trim().toUpperCase() : "";
    const name = typeof body.name === "string" ? body.name.trim() : `Table ${number}`;
    if (!/^[A-Z0-9-]{1,12}$/.test(number) || name.length > 60) return NextResponse.json({ error: "Enter a valid table number and name." }, { status: 400 });
    const db = await getDb();
    const existing = await db.collection("tables").findOne({ number });
    if (existing) {
      if (existing.active !== false) return NextResponse.json({ error: "That table already exists." }, { status: 409 });
      await db.collection("tables").updateOne({ _id: existing._id }, { $set: { name, active: true } });
    } else await db.collection("tables").insertOne({ number, name, active: true, createdAt: new Date().toISOString() });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Could not add table" }, { status: 500 }); }
}

export async function PATCH(request: Request) {
  const denied = await requireManager();
  if (denied) return denied;
  try {
    const body = await request.json() as { id?: unknown; active?: unknown };
    if (typeof body.id !== "string" || typeof body.active !== "boolean") return NextResponse.json({ error: "Invalid table update" }, { status: 400 });
    const { ObjectId } = await import("mongodb");
    if (!ObjectId.isValid(body.id)) return NextResponse.json({ error: "Invalid table" }, { status: 400 });
    const result = await (await getDb()).collection("tables").updateOne({ _id: new ObjectId(body.id) }, { $set: { active: body.active } });
    if (!result.matchedCount) return NextResponse.json({ error: "Table not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Could not update table" }, { status: 500 }); }
}
