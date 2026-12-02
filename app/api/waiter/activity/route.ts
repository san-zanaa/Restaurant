import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";
import { requireWaiter } from "@/lib/waiter-auth";

export async function POST(request: Request) {
  const denied = await requireWaiter();
  if (denied) return denied;
  try {
    const session = await auth.api.getSession({ query: { disableCookieCache: true }, headers: request.headers });
    if (session?.user.id) await (await getDb()).collection("staff").updateOne({ userId: session.user.id, status: "active" }, { $set: { lastLoginAt: new Date().toISOString() } });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Could not save staff activity" }, { status: 500 }); }
}
