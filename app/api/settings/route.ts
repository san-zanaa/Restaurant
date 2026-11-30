import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { ensureSeed } from "@/lib/seed";
import { DEFAULT_WIFI_SETTINGS, RESTAURANT_BRAND } from "@/lib/restaurant-config";

export async function GET() {
  try {
    await ensureSeed();
    const db = await getDb();
    const wifi = await db.collection("settings").findOne({ key: "wifi" });
    const charges = await db.collection("settings").findOne({ key: "charges" });
    const restaurant = await db.collection("settings").findOne({ key: "restaurant" });
    const showWifi = wifi ? wifi.visible === true : DEFAULT_WIFI_SETTINGS.visible;
    return NextResponse.json({
      restaurant: {
        name: restaurant?.name ?? RESTAURANT_BRAND.name,
        logo: restaurant?.logo ?? RESTAURANT_BRAND.logo,
      },
      wifi: showWifi && wifi
        ? { visible: true, ssid: wifi.ssid, password: wifi.password }
        : { visible: showWifi, ssid: showWifi ? DEFAULT_WIFI_SETTINGS.ssid : "", password: showWifi ? DEFAULT_WIFI_SETTINGS.password : "" },
      charges: charges
        ? {
            taxRate: charges.taxRate ?? 0.08,
            serviceChargeRate: charges.serviceChargeRate ?? 0.05,
            discountRate: charges.discountRate ?? 0,
          }
        : { taxRate: 0.08, serviceChargeRate: 0.05, discountRate: 0 },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
