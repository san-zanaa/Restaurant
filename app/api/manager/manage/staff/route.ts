import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { requireManager } from "@/lib/manager-auth";
import { getRestaurantDateBounds, getRestaurantDateString } from "@/lib/restaurant-time";

const hashCode = (code: string) => createHash("sha256").update(code).digest("hex");

export async function GET() {
  const denied = await requireManager();
  if (denied) return denied;
  try {
    const db = await getDb();
    const staff = await db.collection("staff").find({}).sort({ createdAt: -1 }).toArray();
    const bounds = getRestaurantDateBounds(getRestaurantDateString());
    const userIds = staff.map((person) => person.userId).filter((id): id is string => typeof id === "string");
    const confirmedCounts = bounds && userIds.length
      ? await db.collection("orders").aggregate([
          { $match: { confirmedBy: { $in: userIds }, confirmedAt: { $gte: bounds.start.toISOString(), $lt: bounds.end.toISOString() } } },
          { $group: { _id: "$confirmedBy", count: { $sum: 1 } } },
        ]).toArray()
      : [];
    const countByWaiter = new Map(confirmedCounts.map((item) => [String(item._id), Number(item.count)]));
    const now = new Date().toISOString();
    return NextResponse.json({ staff: staff.map((person) => ({
      _id: String(person._id), name: String(person.name ?? ""), phone: String(person.phone ?? ""),
      status: String(person.status ?? "active"), createdAt: String(person.createdAt ?? ""),
      lastLogin: typeof person.lastLoginAt === "string" ? person.lastLoginAt : null,
      confirmedToday: typeof person.userId === "string" ? countByWaiter.get(person.userId) ?? 0 : 0,
      codeStatus: person.inviteCodeHash
        ? (typeof person.codeExpiresAt === "string" && person.codeExpiresAt <= now ? "expired" : "active")
        : String(person.inviteCodeStatus ?? "unused"),
      codeExpiresAt: typeof person.codeExpiresAt === "string" ? person.codeExpiresAt : null,
    })) });
  } catch { return NextResponse.json({ error: "Could not load staff" }, { status: 500 }); }
}

export async function POST(request: Request) {
  const denied = await requireManager();
  if (denied) return denied;
  try {
    const body = await request.json() as { name?: unknown; phone?: unknown };
    if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 100 || typeof body.phone !== "string" || !body.phone.trim() || body.phone.trim().length > 40) return badRequest();
    const code = randomBytes(5).toString("hex").toUpperCase();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 4 * 60 * 60 * 1000).toISOString();
    await (await getDb()).collection("staff").insertOne({ name: body.name.trim(), phone: body.phone.trim(), status: "invited", inviteCodeHash: hashCode(code), inviteCodeStatus: "active", codeIssuedAt: now.toISOString(), codeExpiresAt: expiresAt, createdAt: now.toISOString() });
    return NextResponse.json({ ok: true, code, expiresAt });
  } catch { return NextResponse.json({ error: "Could not create staff member" }, { status: 500 }); }
}

export async function PATCH(request: Request) {
  const denied = await requireManager();
  if (denied) return denied;
  try {
    const body = await request.json() as { id?: unknown; action?: unknown };
    if (typeof body.id !== "string" || !ObjectId.isValid(body.id) || !["disable", "enable", "remove", "reset"].includes(String(body.action))) return badRequest();
    const db = await getDb();
    const id = new ObjectId(body.id);
    const person = await db.collection("staff").findOne({ _id: id });
    if (!person) return NextResponse.json({ error: "Staff member not found" }, { status: 404 });
    if (body.action === "reset") {
      if (person.status === "removed") return NextResponse.json({ error: "A removed staff member cannot receive a new code." }, { status: 409 });
      const code = randomBytes(5).toString("hex").toUpperCase();
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 4 * 60 * 60 * 1000).toISOString();
      await db.collection("staff").updateOne({ _id: id }, { $set: { inviteCodeHash: hashCode(code), inviteCodeStatus: "active", codeIssuedAt: now.toISOString(), codeExpiresAt: expiresAt } });
      return NextResponse.json({ ok: true, code, expiresAt });
    }
    if (body.action === "enable" && person.status === "removed") return NextResponse.json({ error: "A removed staff member cannot be re-enabled." }, { status: 409 });
    const status = body.action === "disable" ? "disabled" : body.action === "enable" ? "active" : "removed";
    const update = body.action === "disable" || body.action === "remove"
      ? { $set: { status, updatedAt: new Date().toISOString(), ...(person.inviteCodeHash ? { inviteCodeStatus: "revoked" } : {}) }, $unset: { inviteCodeHash: "", codeExpiresAt: "" } }
      : { $set: { status, updatedAt: new Date().toISOString() } };
    await db.collection("staff").updateOne({ _id: id }, update);
    if ((body.action === "disable" || body.action === "remove") && typeof person.userId === "string") {
      await db.collection("session").deleteMany({ userId: person.userId });
    }
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Could not update staff member" }, { status: 500 }); }
}

function badRequest() { return NextResponse.json({ error: "Enter a staff name and phone number." }, { status: 400 }); }
