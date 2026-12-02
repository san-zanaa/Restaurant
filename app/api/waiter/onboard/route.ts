import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { code?: unknown; validateOnly?: boolean };
    if (typeof body.code !== "string" || !/^[a-fA-F0-9]{10}$/.test(body.code)) return NextResponse.json({ error: "Enter a valid onboarding code." }, { status: 400 });
    const db = await getDb();
    const inviteHash = createHash("sha256").update(body.code.toUpperCase()).digest("hex");
    const invite = await db.collection("staff").findOne({ inviteCodeHash: inviteHash, inviteCodeStatus: "active", status: { $in: ["invited", "active"] }, codeExpiresAt: { $gt: new Date().toISOString() } });
    if (!invite) return NextResponse.json({ error: "This code is invalid or has expired." }, { status: 400 });
    if (body.validateOnly === true) return NextResponse.json({ valid: true });
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return NextResponse.json({ valid: true });
    if (invite.status === "active" && invite.userId !== session.user.id) {
      return NextResponse.json({ error: "Sign in with the account already linked to this staff profile." }, { status: 409 });
    }
    const email = session.user.email.toLowerCase();
    const existing = await db.collection("staff").findOne({ email, _id: { $ne: invite._id } });
    if (existing) return NextResponse.json({ error: "This account is already linked to another staff profile." }, { status: 409 });
    const linked = await db.collection("staff").updateOne({ _id: invite._id, status: invite.status, inviteCodeStatus: "active", inviteCodeHash: inviteHash, codeExpiresAt: { $gt: new Date().toISOString() } }, { $set: { userId: session.user.id, email, status: "active", inviteCodeStatus: "used", inviteCodeUsedAt: new Date().toISOString(), lastLoginAt: new Date().toISOString() }, $unset: { inviteCodeHash: "" } });
    if (!linked.matchedCount) return NextResponse.json({ error: "This code has already been used." }, { status: 409 });
    if (ObjectId.isValid(session.user.id)) await db.collection("user").updateOne({ _id: new ObjectId(session.user.id) }, { $set: { role: "waiter" } });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Could not complete staff onboarding" }, { status: 500 }); }
}
