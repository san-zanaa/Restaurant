"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Eye, EyeOff, Save } from "lucide-react";
import Link from "next/link";

import { RESTAURANT_BRAND } from "@/lib/restaurant-config";
import { playManagerOrderSound } from "@/lib/manager-order-sound";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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

  return (
    <div className="space-y-4">
      <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground"><ArrowLeft className="size-4" /> {backLabel}</Link>
      <header>
        <p className="text-xs font-bold tracking-widest text-ros-accent uppercase">{eyebrow}</p>
        <h1 className="mt-1 text-xl font-extrabold">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Restaurant, Wi-Fi, printing and account.</p>
      </header>
      {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      {message && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 dark:bg-emerald-300/10 dark:text-emerald-100">{message}</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/70 shadow-sm">
          <CardHeader><CardTitle className="text-base font-bold">Restaurant information</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Field label="Restaurant name" value={value.restaurant.name} onChange={(name) => update("restaurant", { name })} required />
            <Field label="Address" value={value.restaurant.address} onChange={(address) => update("restaurant", { address })} />
            <Field label="Phone" value={value.restaurant.phone} onChange={(phone) => update("restaurant", { phone })} />
            <Field label="Logo path (local /assets/...)" value={value.restaurant.logo} onChange={(logo) => update("restaurant", { logo })} required />
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader><CardTitle className="text-base font-bold">Guest Wi-Fi</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Field label="Network name" value={value.wifi.ssid} onChange={(ssid) => update("wifi", { ssid })} required />
            <div className="space-y-1.5">
              <Label htmlFor="wifi-password">Password</Label>
              <div className="flex gap-2">
                <Input id="wifi-password" type={showPassword ? "text" : "password"} value={value.wifi.password} onChange={(e) => update("wifi", { password: e.target.value })} maxLength={150} className="min-w-0 flex-1" />
                <Button type="button" variant="outline" size="icon" onClick={() => setShowPassword((x) => !x)} aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </Button>
              </div>
            </div>
            <Toggle label="Show Wi-Fi details to customers" checked={value.wifi.visible} onChange={(visible) => update("wifi", { visible })} />
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader><CardTitle className="text-base font-bold">Notifications</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Toggle label="Play a sound for new confirmed orders" checked={value.notifications.orderSound} onChange={(orderSound) => update("notifications", { orderSound })} />
            <Button type="button" variant="outline" size="sm" onClick={playManagerOrderSound}>Test sound</Button>
          </CardContent>
        </Card>
        <Card className="border-border/70 shadow-sm">
          <CardHeader><CardTitle className="text-base font-bold">Printing</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="paper-size">Paper size</Label>
              <select id="paper-size" value={value.printing.paperSize} onChange={(e) => update("printing", { paperSize: e.target.value })} className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50">
                <option>A4</option><option>A5</option><option>80mm</option>
              </select>
            </div>
            <Toggle label="Include restaurant name on tickets" checked={value.printing.includeRestaurantName} onChange={(includeRestaurantName) => update("printing", { includeRestaurantName })} />
          </CardContent>
        </Card>
      </div>
      <Button onClick={() => void save()} disabled={busy || loading} className="w-full">
        <Save className="size-4" />{loading ? "Loading settings…" : busy ? "Saving…" : "Save settings"}
      </Button>
      <Card className="border-border/70 shadow-sm">
        <CardHeader><CardTitle className="text-base font-bold">My account</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <Button type="button" variant="outline" className="w-full justify-start">Change password</Button>
          <Button type="button" variant="outline" className="w-full justify-start text-destructive">Log out</Button>
          <p className="text-xs text-muted-foreground">Account actions are placeholders in this demo.</p>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input type={type} required={required} maxLength={type === "tel" ? 40 : 240} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-[#e2711d]" />
    </label>
  );
}