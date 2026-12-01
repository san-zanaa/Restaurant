"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Eye, EyeOff, Save } from "lucide-react";
import Link from "next/link";

import { RESTAURANT_BRAND } from "@/lib/restaurant-config";
import { playManagerOrderSound } from "@/lib/manager-order-sound";

type Settings = { restaurant: { name: string; address: string; phone: string; logo: string }; wifi: { visible: boolean; ssid: string; password: string }; printing: { paperSize: string; includeRestaurantName: boolean }; notifications: { orderSound: boolean } };
const initial: Settings = { restaurant: { name: RESTAURANT_BRAND.name, address: "", phone: "", logo: RESTAURANT_BRAND.logo }, wifi: { visible: true, ssid: "", password: "" }, printing: { paperSize: "A4", includeRestaurantName: true }, notifications: { orderSound: true } };

export function ManagerSettingsPage({
  backHref = "/manager/manage",
  backLabel = "Manage",
  eyebrow = "Manager",
}: {
  backHref?: string;
  backLabel?: string;
  eyebrow?: string;
}) {
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => { void fetch("/api/manager/settings", { cache: "no-store" }).then(async (r) => { const data = await r.json(); if (!r.ok) throw new Error(data.error); setValue((old) => ({ ...old, ...data })); }).catch((e) => setError(e.message || "Could not load settings.")).finally(() => setLoading(false)); }, []);

  async function save() {
    setBusy(true); setError(""); setMessage("");
    try { const res = await fetch("/api/manager/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(value) }); const data = await res.json(); if (!res.ok) throw new Error(data.error); setMessage("Settings saved."); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not save settings."); }
    finally { setBusy(false); }
  }
  const update = <K extends keyof Settings>(key: K, part: Partial<Settings[K]>) => setValue((old) => ({ ...old, [key]: { ...old[key], ...part } }));
  return <div className="space-y-4 px-4 pt-4 pb-4">
    <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground"><ArrowLeft className="size-4" /> {backLabel}</Link>
    <header><p className="text-xs font-bold tracking-widest text-ros-accent uppercase">{eyebrow}</p><h1 className="mt-1 text-xl font-extrabold">Settings</h1><p className="mt-1 text-sm text-muted-foreground">Restaurant, Wi-Fi, printing and account.</p></header>
    {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}{message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 dark:bg-emerald-300/10 dark:text-emerald-100">{message}</p>}
    <section className="card card-border space-y-3 rounded-2xl border bg-card p-4"><h2 className="font-bold">Restaurant information</h2><Field label="Restaurant name" value={value.restaurant.name} onChange={(name) => update("restaurant", { name })} required /><Field label="Address" value={value.restaurant.address} onChange={(address) => update("restaurant", { address })} /><Field label="Phone" value={value.restaurant.phone} onChange={(phone) => update("restaurant", { phone })} /><Field label="Logo path (local /assets/...)" value={value.restaurant.logo} onChange={(logo) => update("restaurant", { logo })} required /></section>
    <section className="card card-border space-y-3 rounded-2xl border bg-card p-4"><h2 className="font-bold">Guest Wi-Fi</h2><Field label="Network name" value={value.wifi.ssid} onChange={(ssid) => update("wifi", { ssid })} required /><label className="block space-y-1 text-sm font-medium">Password<div className="flex gap-2"><input type={showPassword ? "text" : "password"} value={value.wifi.password} onChange={(e) => update("wifi", { password: e.target.value })} maxLength={150} className="input min-w-0 flex-1 bg-background" /><button type="button" onClick={() => setShowPassword((x) => !x)} aria-label={showPassword ? "Hide password" : "Show password"} className="btn btn-square btn-outline rounded-xl"><>{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</></button></div></label><Toggle label="Show Wi-Fi details to customers" checked={value.wifi.visible} onChange={(visible) => update("wifi", { visible })} /></section>
    <section className="card card-border space-y-3 rounded-2xl border bg-card p-4"><h2 className="font-bold">Notifications</h2><Toggle label="Play a sound for new confirmed orders" checked={value.notifications.orderSound} onChange={(orderSound) => update("notifications", { orderSound })} /><button type="button" onClick={playManagerOrderSound} className="btn btn-outline btn-sm">Test sound</button></section>
    <section className="card card-border space-y-3 rounded-2xl border bg-card p-4"><h2 className="font-bold">Printing</h2><label className="block space-y-1 text-sm font-medium">Paper size<select value={value.printing.paperSize} onChange={(e) => update("printing", { paperSize: e.target.value })} className="select w-full bg-background"><option>A4</option><option>A5</option><option>80mm</option></select></label><Toggle label="Include restaurant name on tickets" checked={value.printing.includeRestaurantName} onChange={(includeRestaurantName) => update("printing", { includeRestaurantName })} /></section>
    <button onClick={() => void save()} disabled={busy || loading} className="btn flex w-full items-center justify-center gap-2 rounded-xl border-ros-accent bg-ros-accent px-4 py-3 font-bold text-white hover:brightness-105 disabled:opacity-50"><Save className="size-4" />{loading ? "Loading settings…" : busy ? "Saving…" : "Save settings"}</button>
    <section className="space-y-3 rounded-2xl border bg-card p-4"><h2 className="font-bold">My account</h2><button type="button" className="w-full rounded-xl border px-4 py-3 text-left text-sm font-semibold">Change password</button><button type="button" className="w-full rounded-xl border px-4 py-3 text-left text-sm font-semibold">Log out</button><p className="text-xs text-muted-foreground">Account actions are placeholders in this demo.</p></section>
  </div>;
}

function Field({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) { return <label className="block space-y-1 text-sm font-medium">{label}<input type={type} required={required} maxLength={type === "tel" ? 40 : 240} value={value} onChange={(e) => onChange(e.target.value)} className="input w-full bg-background font-normal" /></label>; }
function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) { return <label className="flex items-center justify-between gap-3 text-sm"><span>{label}</span><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="toggle toggle-primary toggle-sm accent-[#e2711d]" /></label>; }
