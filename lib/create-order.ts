import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { ensureSeed } from "@/lib/seed";
import { dishPrice, type DishPrice } from "@/lib/dish-price";
import { MongoServerError, ObjectId, type Document } from "mongodb";

function genCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function createOrder(req: Request, confirmedBy?: string) {
  try {
    await ensureSeed();
    const body = (await req.json()) as {
      tableId?: string;
      items?: unknown[];
      paymentMethod?: string;
      submissionId?: string;
    };
    const { tableId, items, paymentMethod } = body;
    const suppliedId = body.submissionId;
    if (suppliedId != null && (typeof suppliedId !== "string" || suppliedId.startsWith("manager:"))) {
      return NextResponse.json({ error: "Invalid submission ID" }, { status: 400 });
    }
    const submissionId = suppliedId && confirmedBy
      ? `manager:${encodeURIComponent(confirmedBy)}:${suppliedId}`
      : suppliedId;

    const orderItemsInput = Array.isArray(items) ? items : [];
    if (typeof tableId !== "string" || !tableId || orderItemsInput.length === 0) {
      return NextResponse.json({ error: "Invalid order" }, { status: 400 });
    }

    const db = await getDb();

    const ordersCollection = db.collection("orders");
    // A partial unique index makes retries with the same submission id atomic,
    // while leaving older documents without a submission id unaffected.
    await ordersCollection.createIndex(
      { submissionId: 1 },
      { unique: true, partialFilterExpression: { submissionId: { $type: "string" } } },
    );

    // Idempotency: return an already-created order for a retried submission.
    if (submissionId) {
      const existing = await ordersCollection.findOne({ submissionId });
      if (existing) {
        return NextResponse.json({ order: { ...existing, _id: existing._id.toString() } });
      }
    }

    // validate table
    let table: Document | null = null;
    if (ObjectId.isValid(tableId)) table = await db.collection("tables").findOne({ _id: new ObjectId(tableId) });
    if (!table) table = await db.collection("tables").findOne({ number: tableId, active: true });
    if (!table || !table.active) {
      return NextResponse.json({ error: "Invalid table" }, { status: 400 });
    }

    // validate items and prices
    const menuItems = await db.collection("menuItems").find({}).toArray();
    const menuMap = new Map(menuItems.map((m) => [String(m._id), m]));

    const orderItems = [];
    let subtotal = 0;
    for (const raw of orderItemsInput) {
      if (raw === null || typeof raw !== "object") {
        return NextResponse.json({ error: "Invalid item" }, { status: 400 });
      }
      const it = raw as { menuItemId?: unknown; quantity?: unknown; note?: unknown };
      const m = menuMap.get(String(it.menuItemId)) as
        | (DishPrice & { _id: unknown; name: string; isAvailable?: boolean; available?: boolean })
        | undefined;
      if (!m || m.isAvailable === false || m.available === false) {
        return NextResponse.json({ error: `Item unavailable: ${it.menuItemId}` }, { status: 400 });
      }
      const qty = Number(it.quantity);
      if (!Number.isInteger(qty) || qty <= 0) {
        return NextResponse.json({ error: "Invalid quantity" }, { status: 400 });
      }
      const price = dishPrice(m);
      const lineTotal = Number((price * qty).toFixed(2));
      subtotal += lineTotal;
      orderItems.push({
        menuItemId: String(m._id),
        name: m.name,
        price,
        quantity: qty,
        note: typeof it.note === "string" ? it.note.slice(0, 500) : "",
        lineTotal,
      });
    }
    subtotal = Number(subtotal.toFixed(2));

    const settings = await db.collection("settings").findOne({ key: "charges" });
    const taxRate = Number(settings?.taxRate ?? 0.08);
    const serviceRate = Number(settings?.serviceChargeRate ?? 0.05);
    const discountRate = Number(settings?.discountRate ?? 0);
    const tax = Number((subtotal * taxRate).toFixed(2));
    const serviceCharge = Number((subtotal * serviceRate).toFixed(2));
    const discount = Number((subtotal * discountRate).toFixed(2));
    const total = Number((subtotal + tax + serviceCharge - discount).toFixed(2));

    const now = new Date().toISOString();
    let confirmation;
    if (confirmedBy) {
      confirmation = { status: "confirmed", confirmedAt: now, confirmedBy };
    } else {
      let code = genCode();
      while (await ordersCollection.findOne({ confirmationCode: code })) {
        code = genCode();
      }
      confirmation = { status: "pending_approval", confirmationCode: code };
    }

    const doc = {
      tableId: String(table._id),
      tableNumber: String(table.number),
      items: orderItems,
      subtotal,
      tax,
      serviceCharge,
      discount,
      total,
      paymentMethod: paymentMethod === "online" ? "online" : "cash",
      paymentStatus: "unpaid",
      ...confirmation,
      submissionId: submissionId || null,
      createdAt: now,
      updatedAt: now,
    };

    let r;
    try {
      r = await ordersCollection.insertOne(doc);
    } catch (error) {
      if (submissionId && error instanceof MongoServerError && error.code === 11000) {
        const existing = await ordersCollection.findOne({ submissionId });
        if (existing) {
          return NextResponse.json({ order: { ...existing, _id: existing._id.toString() } });
        }
      }
      throw error;
    }

    return NextResponse.json({ order: { ...doc, _id: r.insertedId.toString() } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
