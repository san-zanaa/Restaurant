import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { ensureSeed } from "@/lib/seed";
import { requireManager } from "@/lib/manager-auth";
import { DEFAULT_WIFI_SETTINGS, RESTAURANT_BRAND } from "@/lib/restaurant-config";

const defaults = {
  restaurant: { ...RESTAURANT_BRAND, address: "", phone: "" },
  wifi: { ...DEFAULT_WIFI_SETTINGS },
  printing: { paperSize: "A4", includeRestaurantName: true },
  notifications: { orderSound: true },
};

export async function GET() {
  const denied = await requireManager();
  if (denied) return denied;
  try {
    await ensureSeed();
    const settings = await (await getDb()).collection("settings").find({ key: { $in: Object.keys(defaults) } }).toArray();
    const byKey = new Map(settings.map((item) => [String(item.key), item]));
    return NextResponse.json({
      restaurant: {
        name: byKey.get("restaurant")?.name ?? defaults.restaurant.name,
        address: byKey.get("restaurant")?.address ?? defaults.restaurant.address,
        phone: byKey.get("restaurant")?.phone ?? defaults.restaurant.phone,
        logo: byKey.get("restaurant")?.logo ?? defaults.restaurant.logo,
      },
      wifi: {
        visible: byKey.get("wifi")?.visible ?? defaults.wifi.visible,
        ssid: byKey.get("wifi")?.ssid ?? defaults.wifi.ssid,
        password: byKey.get("wifi")?.password ?? defaults.wifi.password,
      },
      printing: {
        paperSize: byKey.get("printing")?.paperSize ?? defaults.printing.paperSize,
        includeRestaurantName: byKey.get("printing")?.includeRestaurantName ?? defaults.printing.includeRestaurantName,
      },
      notifications: {
        orderSound: byKey.get("notifications")?.orderSound ?? defaults.notifications.orderSound,
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not load manager settings" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const denied = await requireManager();
  if (denied) return denied;
  try {
    const body = await request.json() as Record<string, unknown>;
    const db = await getDb();
    const updates: { key: string; value: Record<string, unknown> }[] = [];

    if (body.restaurant !== undefined) {
      if (!isRecord(body.restaurant)) return badRequest();
      const value = body.restaurant;
      if (!isText(value.name, 80) || !value.name.trim() || !isText(value.address, 240) || !isText(value.phone, 40) || !isLocalAsset(value.logo)) return badRequest();
      updates.push({ key: "restaurant", value: { name: value.name.trim(), address: value.address.trim(), phone: value.phone.trim(), logo: value.logo } });
    }
    if (body.wifi !== undefined) {
      if (!isRecord(body.wifi)) return badRequest();
      const value = body.wifi;
      if (typeof value.visible !== "boolean" || !isText(value.ssid, 100) || !isText(value.password, 150)) return badRequest();
      updates.push({ key: "wifi", value: { visible: value.visible, ssid: value.ssid.trim(), password: value.password } });
    }
    if (body.printing !== undefined) {
      if (!isRecord(body.printing)) return badRequest();
      const value = body.printing;
      if (!(typeof value.paperSize === "string" && ["A4", "A5", "80mm"].includes(value.paperSize)) || typeof value.includeRestaurantName !== "boolean") return badRequest();
      updates.push({ key: "printing", value: { paperSize: value.paperSize, includeRestaurantName: value.includeRestaurantName } });
    }
    if (body.notifications !== undefined) {
      if (!isRecord(body.notifications) || typeof body.notifications.orderSound !== "boolean") return badRequest();
      updates.push({ key: "notifications", value: { orderSound: body.notifications.orderSound } });
    }
    if (!updates.length) return badRequest();

    await Promise.all(updates.map(({ key, value }) => db.collection("settings").updateOne(
      { key },
      { $set: value, $setOnInsert: { key } },
      { upsert: true },
    )));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not save manager settings" }, { status: 500 });
  }
}

function isText(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length <= max;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isLocalAsset(value: unknown): value is string {
  return typeof value === "string" && value.startsWith("/assets/") && !value.includes("..") && value.length <= 200;
}

function badRequest() {
  return NextResponse.json({ error: "Invalid manager settings" }, { status: 400 });
}
