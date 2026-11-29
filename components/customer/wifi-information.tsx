"use client";

import { useEffect, useState } from "react";
import { Wifi, Eye } from "lucide-react";
import { WifiPasswordDialog } from "@/components/customer/wifi-password-dialog";
import type { WifiSettings } from "@/lib/types";

export function WifiInformation() {
  const [settings, setSettings] = useState<WifiSettings | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => setSettings(d.wifi))
      .catch(() => {});
  }, []);

  if (!settings || !settings.visible) return null;

  return (
    <>
      <div className="mx-4 mt-3 flex items-center justify-between gap-3 rounded-2xl border border-ros-accent/20 bg-gradient-to-r from-ros-accent/10 via-ros-accent/5 to-transparent p-3.5 shadow-sm">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ros-accent text-white shadow-md shadow-ros-accent/30">
            <Wifi className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">Free Restaurant Wi-Fi</p>
            <p className="truncate text-xs text-muted-foreground">
              {settings.ssid} · Connect and enjoy your meal
            </p>
          </div>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="flex shrink-0 items-center gap-1.5 rounded-full border border-ros-accent/40 bg-background px-3 py-2 text-xs font-bold text-ros-accent shadow-sm transition hover:bg-ros-accent/10 active:scale-95"
        >
          <Eye className="size-3.5" /> View Password
        </button>
      </div>

      <WifiPasswordDialog
        open={open}
        onClose={() => setOpen(false)}
        ssid={settings.ssid}
        password={settings.password}
      />
    </>
  );
}