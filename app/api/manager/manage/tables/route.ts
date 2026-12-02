import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { ensureSeed } from "@/lib/seed";
import { requireManager } from "@/lib/manager-auth";

export async function GET() {
  const denied = await requireManager();
  if (denied) return denied;
  try {
    await ensureSeed();
    const tables = await (await getDb()).collection("tables").find({ active: true }).sort({ number: 1 }).toArray();
    return NextResponse.json({ tables: tables.map((t) => ({ _id: String(t._id), number: String(t.number), name: String(t.name ?? `Table ${t.number}`), active: true })) });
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
    const tables = (await getDb()).collection("tables");
    const existing = await tables.findOne({ number }, { sort: { active: -1, _id: 1 } });
    if (existing) {
      const restored = await tables.updateOne({ _id: existing._id, active: { $ne: true } }, { $set: { name, active: true } });
      if (!restored.matchedCount) return NextResponse.json({ error: "An active table already uses that number." }, { status: 409 });
    } else await tables.insertOne({ number, name, active: true, createdAt: new Date().toISOString() });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Could not add table" }, { status: 500 }); }
}

export async function PATCH(request: Request) {
  const denied = await requireManager();
  if (denied) return denied;
  try {
    const body = await request.json() as { id?: unknown; active?: unknown };
    if (typeof body.id !== "string" || typeof body.active !== "boolean") return NextResponse.json({ error: "Invalid table update" }, { status: 400 });
    if (!ObjectId.isValid(body.id)) return NextResponse.json({ error: "Invalid table" }, { status: 400 });
    const tables = (await getDb()).collection("tables");
    const table = await tables.findOne({ _id: new ObjectId(body.id) });
    if (!table) return NextResponse.json({ error: "Table not found" }, { status: 404 });

    if (body.active) {
      if (await tables.findOne({ number: table.number, _id: { $ne: table._id }, active: true })) {
        return NextResponse.json({ error: "An active table already uses that number." }, { status: 409 });
      }
      await tables.updateOne({ _id: table._id }, { $set: { active: true } });
    } else {
      // Older databases can contain duplicate table numbers from concurrent seeding.
      await tables.updateMany({ number: table.number }, { $set: { active: false } });
    }
    return NextResponse.json({ ok: true, number: table.number });
  } catch { return NextResponse.json({ error: "Could not update table" }, { status: 500 }); }
}
