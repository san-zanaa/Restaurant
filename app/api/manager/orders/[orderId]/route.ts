import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { requireManager } from "@/lib/manager-auth";

const transitions = {
  preparing: "confirmed",
  ready: "preparing",
  served: "ready",
} as const;

const managerStatuses = ["confirmed", "preparing", "ready", "served"];

type RouteContext = { params: Promise<{ orderId: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const denied = await requireManager();
  if (denied) return denied;
  try {
    const { orderId } = await params;
    if (!ObjectId.isValid(orderId)) return NextResponse.json({ error: "Invalid order id" }, { status: 400 });
    const body = await request.json() as { status?: unknown };
    if (typeof body.status !== "string" || !Object.hasOwn(transitions, body.status)) {
      return NextResponse.json({ error: "Invalid next status" }, { status: 400 });
    }
    const nextStatus = body.status as keyof typeof transitions;
    const expectedStatus = transitions[nextStatus];
    const db = await getDb();
    const updatedAt = new Date().toISOString();
    const result = await db.collection("orders").updateOne(
      { _id: new ObjectId(orderId), status: expectedStatus },
      { $set: { status: nextStatus, updatedAt } },
    );
    if (!result.matchedCount) {
      const order = await db.collection("orders").findOne({ _id: new ObjectId(orderId) }, { projection: { status: 1 } });
      if (!order || !managerStatuses.includes(String(order.status))) return NextResponse.json({ error: "Order not found" }, { status: 404 });
      return NextResponse.json({ error: "Order status changed. Refresh and try again." }, { status: 409 });
    }
    return NextResponse.json({ ok: true, order: { _id: orderId, status: nextStatus, updatedAt } });
  } catch {
    return NextResponse.json({ error: "Could not update order status" }, { status: 500 });
  }
}

export async function POST(_request: Request, { params }: RouteContext) {
  const denied = await requireManager();
  if (denied) return denied;
  try {
    const { orderId } = await params;
    if (!ObjectId.isValid(orderId)) return NextResponse.json({ error: "Invalid order id" }, { status: 400 });
    const printedAt = new Date().toISOString();
    const result = await (await getDb()).collection("orders").updateOne(
      { _id: new ObjectId(orderId), status: { $in: managerStatuses } },
      { $set: { printedAt } },
    );
    if (!result.matchedCount) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    return NextResponse.json({ ok: true, printedAt });
  } catch {
    return NextResponse.json({ error: "Could not record print initiation" }, { status: 500 });
  }
}
