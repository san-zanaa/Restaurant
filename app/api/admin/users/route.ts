import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { auth } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/admin-auth";
import { USER_ROLES, isUserRole } from "@/lib/roles";

export const dynamic = "force-dynamic";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const db = await getDb();
    const [users, sessionCounts] = await Promise.all([
      db.collection("user").find({}).sort({ createdAt: -1 }).limit(300).toArray(),
      db.collection("session").aggregate([{ $group: { _id: "$userId", count: { $sum: 1 } } }]).toArray(),
    ]);
    const sessionsByUser = new Map(sessionCounts.map((row) => [String(row._id), Number(row.count ?? 0)]));
    return NextResponse.json(
      {
        users: users.map((user) => ({
          _id: String(user._id),
          name: String(user.name ?? ""),
          email: String(user.email ?? ""),
          role: isUserRole(user.role) ? user.role : "customer",
          emailVerified: Boolean(user.emailVerified),
          createdAt: String(user.createdAt ?? ""),
          activeSessions: sessionsByUser.get(String(user._id)) ?? 0,
        })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Could not load users" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const body = (await request.json()) as { name?: unknown; email?: unknown; password?: unknown; role?: unknown };
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const role = body.role ?? "customer";

    if (!name || name.length > 100 || !EMAIL_PATTERN.test(email)) {
      return NextResponse.json({ error: "Enter a name and a valid email address." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: "The password must be at least 8 characters." }, { status: 400 });
    }
    if (!isUserRole(role)) {
      return NextResponse.json({ error: "Choose a valid role." }, { status: 400 });
    }

    const db = await getDb();
    const existing = await db.collection("user").findOne({ email });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    try {
      await auth.api.signUpEmail({
        body: { email, password, name },
        headers: new Headers(),
      });
    } catch (e) {
      // better-auth throws APIError for duplicate emails / weak passwords.
      const message = e instanceof Error ? e.message : "Could not create the account";
      return NextResponse.json({ error: message }, { status: 400 });
    }

    await db.collection("user").updateOne({ email }, { $set: { role } });
    return NextResponse.json({ ok: true, email, role });
  } catch {
    return NextResponse.json({ error: "Could not create the account" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const body = (await request.json()) as { id?: unknown; role?: unknown };
    if (typeof body.id !== "string" || !ObjectId.isValid(body.id) || !isUserRole(body.role)) {
      return NextResponse.json({ error: "Invalid role change" }, { status: 400 });
    }
    if (!USER_ROLES.includes(body.role as (typeof USER_ROLES)[number])) {
      return NextResponse.json({ error: "Invalid role change" }, { status: 400 });
    }

    const db = await getDb();
    const users = db.collection("user");
    const id = new ObjectId(body.id);
    const target = await users.findOne({ _id: id });
    if (!target) return NextResponse.json({ error: "Account not found" }, { status: 404 });

    const currentRole = typeof target.role === "string" ? target.role : "customer";
    if (currentRole === body.role) return NextResponse.json({ ok: true, role: currentRole, unchanged: true });

    const session = await auth.api.getSession({ query: { disableCookieCache: true }, headers: request.headers });
    if (session?.user && String(target._id) === String(session.user.id)) {
      return NextResponse.json({ error: "You cannot change your own role." }, { status: 409 });
    }

    if (currentRole === "admin") {
      const adminCount = await users.countDocuments({ role: "admin" });
      if (adminCount <= 1) {
        return NextResponse.json({ error: "This is the last admin account. Grant admin to someone else first." }, { status: 409 });
      }
    }

    await users.updateOne({ _id: id }, { $set: { role: body.role, updatedAt: new Date().toISOString() } });
    // Force a fresh sign-in so the previous permissions stop applying immediately.
    await db.collection("session").deleteMany({ userId: String(target._id) });

    return NextResponse.json({ ok: true, role: body.role });
  } catch {
    return NextResponse.json({ error: "Could not change the role" }, { status: 500 });
  }
}
