import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { ensureSeed } from "@/lib/seed";

export async function GET() {
  try {
    await ensureSeed();
    const db = await getDb();
    const wifi = await db.collection("settings").findOne({ key: "wifi" });
    const charges = await db.collection("settings").findOne({ key: "charges" });
    return NextResponse.json({
      wifi: wifi
        ? { visible: wifi.visible, ssid: wifi.ssid, password: wifi.password }
        : { visible: false, ssid: "", password: "" },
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