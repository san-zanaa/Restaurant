import { auth } from "@/lib/auth";
import { createOrder } from "@/lib/create-order";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { resolveMenuImage } from "@/lib/menu-image";
import { getRestaurantDateBounds, getRestaurantDateString } from "@/lib/restaurant-time";
import { requireManager } from "@/lib/manager-auth";

const MANAGER_STATUSES = ["confirmed", "preparing", "ready", "served"] as const;

export async function GET(request: Request) {
  const denied = await requireManager();
  if (denied) return denied;
  try {
    if (new URL(request.url).searchParams.get("scope") === "mine") {
      const session = await auth.api.getSession({ query: { disableCookieCache: true }, headers: request.headers });
      if (!session?.user.id) return NextResponse.json({ error: "Sign in to see your orders." }, { status: 401 });
      const db = await getDb();
      // Orders created by staff have no customer code. Confirming a customer order retains its code.
      const orders = await db.collection("orders").find(
        { confirmedBy: session.user.id, confirmationCode: { $exists: false } },
        { projection: { tableNumber: 1, "items.name": 1, "items.quantity": 1, total: 1, createdAt: 1, status: 1 } },
      ).sort({ createdAt: -1 }).toArray();
      return NextResponse.json({ orders }, { headers: { "Cache-Control": "no-store" } });
    }
    const requestedDate = new URL(request.url).searchParams.get("date") ?? getRestaurantDateString();
    const bounds = getRestaurantDateBounds(requestedDate);
    if (!bounds) return NextResponse.json({ error: "Invalid date. Use YYYY-MM-DD." }, { status: 400 });

    const db = await getDb();
    const orders = await db.collection("orders").find(
      {
        status: { $in: [...MANAGER_STATUSES] },
        $or: [
          { confirmedAt: { $gte: bounds.start.toISOString(), $lt: bounds.end.toISOString() } },
          { confirmedAt: { $exists: false }, createdAt: { $gte: bounds.start.toISOString(), $lt: bounds.end.toISOString() } },
          { confirmedAt: null, createdAt: { $gte: bounds.start.toISOString(), $lt: bounds.end.toISOString() } },
        ],
      },
      { projection: { tableNumber: 1, items: 1, subtotal: 1, tax: 1, serviceCharge: 1, discount: 1, total: 1, status: 1, createdAt: 1, confirmedAt: 1, updatedAt: 1, printedAt: 1 } },
    ).sort({ confirmedAt: -1, createdAt: -1 }).toArray();

    const menuIds = [...new Set(orders.flatMap((order) => Array.isArray(order.items)
      ? order.items.map((item: { menuItemId?: unknown }) => String(item.menuItemId ?? ""))
      : []))].filter(ObjectId.isValid).map((id) => new ObjectId(id));
    const menuItems = menuIds.length
      ? await db.collection("menuItems").find({ _id: { $in: menuIds } }, { projection: { image: 1, categorySlug: 1 } }).toArray()
      : [];
    const imageById = new Map(menuItems.map((item) => [String(item._id), resolveMenuImage(String(item.image ?? ""))]));

    return NextResponse.json({
      date: requestedDate,
      orders: orders.map((order) => ({
        _id: String(order._id),
        tableNumber: String(order.tableNumber ?? ""),
        status: String(order.status),
        createdAt: String(order.createdAt ?? ""),
        confirmedAt: typeof order.confirmedAt === "string" ? order.confirmedAt : undefined,
        updatedAt: String(order.updatedAt ?? order.createdAt ?? ""),
        printedAt: typeof order.printedAt === "string" ? order.printedAt : undefined,
        items: (Array.isArray(order.items) ? order.items : []).map((item: Record<string, unknown>) => ({
          menuItemId: String(item.menuItemId ?? ""),
          name: String(item.name ?? ""),
          price: Number(item.price ?? 0),
          quantity: Number(item.quantity ?? 0),
          note: typeof item.note === "string" ? item.note : "",
          lineTotal: Number(item.lineTotal ?? Number(item.price ?? 0) * Number(item.quantity ?? 0)),
          image: imageById.get(String(item.menuItemId ?? "")),
        })),
        subtotal: Number(order.subtotal ?? 0),
        tax: Number(order.tax ?? 0),
        serviceCharge: Number(order.serviceCharge ?? 0),
        discount: Number(order.discount ?? 0),
        total: Number(order.total ?? 0),
      })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not load manager orders" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const denied = await requireManager();
  if (denied) return denied;
  const session = await auth.api.getSession({ query: { disableCookieCache: true }, headers: request.headers });
  const confirmedBy = session?.user.id;
  if (!confirmedBy) return NextResponse.json({ error: "Manager access required" }, { status: 401 });
  return createOrder(request, confirmedBy);
}
