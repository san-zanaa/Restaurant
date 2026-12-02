import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";

/**
 * The one and only invitation endpoint: it validates the SHA-256 code, consumes
 * it once, links the staff profile to the authenticated Better Auth user and
 * promotes that user to `waiter`.
 *
 * Two response shapes exist on purpose:
 *   - `validateOnly: true`  -> a read-only existence probe. Safe without a
 *     session because it consumes nothing, and it is what lets the onboarding
 *     page warn about a bad code before an account is created.
 *   - anything else         -> consumes the code, so a real Better Auth session
 *     is required *before* the database is touched. Without one it answers 401
 *     and can never return a successful onboarding result.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json() as { code?: unknown; validateOnly?: boolean };
    if (typeof body.code !== "string" || !/^[a-fA-F0-9]{10}$/.test(body.code)) {
      return NextResponse.json({ error: "Enter a valid onboarding code." }, { status: 400 });
    }
    const inviteHash = createHash("sha256").update(body.code.toUpperCase()).digest("hex");
    const inviteFilter = {
      inviteCodeHash: inviteHash,
      inviteCodeStatus: "active",
      status: { $in: ["invited", "active"] },
      codeExpiresAt: { $gt: new Date().toISOString() },
    };

    if (body.validateOnly === true) {
      const probe = await (await getDb()).collection("staff").findOne(inviteFilter, { projection: { _id: 1 } });
      if (!probe) return NextResponse.json({ error: "This code is invalid or has expired." }, { status: 400 });
      return NextResponse.json({ valid: true });
    }

    // Consuming starts here. The identity comes from the server-side session —
    // never from anything the client sent — and an anonymous request is turned
    // away before the invitation is even looked at.
    const session = await auth.api.getSession({ query: { disableCookieCache: true }, headers: request.headers });
    const user = session?.user;
    if (!user) {
      return NextResponse.json({ error: "Sign in before using an onboarding code." }, { status: 401 });
    }
    const email = user.email.toLowerCase();

    const db = await getDb();
    const invite = await db.collection("staff").findOne(inviteFilter);
    if (!invite) return NextResponse.json({ error: "This code is invalid or has expired." }, { status: 400 });

    // One staff profile maps to exactly one account.
    if (invite.status === "active" && invite.userId && invite.userId !== user.id) {
      return NextResponse.json({ error: "Sign in with the account already linked to this staff profile." }, { status: 409 });
    }
    const alreadyLinked = await db.collection("staff").findOne({ email, _id: { $ne: invite._id } });
    if (alreadyLinked) {
      return NextResponse.json({ error: "This account is already linked to another staff profile." }, { status: 409 });
    }

    // Atomic claim: the filter repeats every invitation condition, so a second
    // request racing on the same code matches nothing and gets a 409 instead of
    // consuming the code twice. The four-hour expiry is re-checked here so a
    // code that expired mid-request still cannot be claimed.
    const linked = await db.collection("staff").findOneAndUpdate(
      { ...inviteFilter, _id: invite._id },
      {
        $set: {
          userId: user.id,
          email,
          status: "active",
          inviteCodeStatus: "used",
          inviteCodeUsedAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
        },
        $unset: { inviteCodeHash: "" },
      },
    );
    if (!linked) return NextResponse.json({ error: "This code has already been used." }, { status: 409 });

    // Only ever grants `waiter` — manager/admin can never come from this route.
    await grantWaiterRole(db, user.id, email);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not complete staff onboarding" }, { status: 500 });
  }
}

/**
 * Sets `role: "waiter"` on the Better Auth user document. The id is tried as an
 * ObjectId first (how this adapter writes `_id`), then as the raw id, then by
 * email, so a non-ObjectId id can never leave the account silently unroled.
 */
async function grantWaiterRole(db: Awaited<ReturnType<typeof getDb>>, userId: string, email: string) {
  // `_id` is an ObjectId in this adapter, but a string id is accepted too.
  const users = db.collection<{ _id: ObjectId | string; email: string; role?: string }>("user");
  const update = { $set: { role: "waiter", updatedAt: new Date().toISOString() } };
  type UserFilter = { _id?: ObjectId | string; email?: string };
  const candidates: UserFilter[] = [
    ...(ObjectId.isValid(userId) ? [{ _id: new ObjectId(userId) }] : []),
    { _id: userId },
    { email },
  ];
  for (const filter of candidates) {
    const result = await users.updateOne(filter, update);
    if (result.matchedCount) return;
  }
}
