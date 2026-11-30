import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { requireWaiter } from "@/lib/waiter-auth";

export async function GET() {
  const denied = await requireWaiter();
  if (denied) return denied;
  try {
    const db = await getDb();
    const orders = await db.collection("orders").find(
      { status: "pending_approval" },
      { projection: { tableId: 1, tableNumber: 1, items: 1, total: 1, createdAt: 1, status: 1 } },
    ).sort({ createdAt: 1 }).toArray();
    return NextResponse.json({ orders: orders.map((order) => ({ ...order, _id: String(order._id) })) });
  } catch {
    return NextResponse.json({ error: "Could not load pending orders" }, { status: 500 });
  }
}
