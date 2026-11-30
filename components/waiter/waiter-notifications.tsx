"use client";

import { useEffect, useRef, useState } from "react";
import { BellRing } from "lucide-react";

type Notice = { key: string; text: string };

export function WaiterNotifications() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const observed = useRef<Set<string> | null>(null);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const [callsResponse, ordersResponse] = await Promise.all([
          fetch("/api/service-requests", { cache: "no-store" }),
          fetch("/api/waiter/orders", { cache: "no-store" }),
        ]);
        if (!callsResponse.ok || !ordersResponse.ok) return;
        const [callsData, ordersData] = await Promise.all([callsResponse.json(), ordersResponse.json()]);
        if (!active) return;
        const events: Notice[] = [
          ...(callsData.requests ?? []).map((r: { _id: string; tableNumber: string }) => ({ key: `call:${r._id}`, text: `Table ${r.tableNumber} is calling` })),
          ...(ordersData.orders ?? []).map((o: { _id: string; tableNumber: string }) => ({ key: `order:${o._id}`, text: `Table ${o.tableNumber} needs a code` })),
        ];
        if (observed.current === null) {
          observed.current = new Set(events.map((event) => event.key));
          return;
        }
        const previous = observed.current;
        const fresh = events.filter((event) => !previous.has(event.key));
        events.forEach((event) => previous.add(event.key));
        if (!fresh.length) return;
        setNotices((current) => [...fresh, ...current].slice(0, 4));
        if (localStorage.getItem("waiter-call-sound") !== "off") playNotice();
      } catch {
        // The task page displays its own loading and error states.
      }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 8000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (!notices.length) return;
    const timer = window.setTimeout(() => setNotices((current) => current.slice(0, -1)), 7000);
    return () => window.clearTimeout(timer);
  }, [notices]);

  if (!notices.length) return null;
  return <div className="fixed inset-x-0 top-16 z-40 mx-auto max-w-md space-y-2 px-3" aria-live="polite">
    {notices.map((notice) => <div key={notice.key} role="status" className="flex items-center gap-3 rounded-2xl bg-[#7d3f0c] px-4 py-3 text-sm font-semibold text-white shadow-lg">
      <BellRing className="size-5 shrink-0" /><span>{notice.text}</span>
    </div>)}
  </div>;
}

function playNotice() {
  try {
    const AudioContextConstructor = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextConstructor) return;
    const context = new AudioContextConstructor();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.65, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.5);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.frequency.setValueAtTime(1175, context.currentTime + 0.16);
    oscillator.stop(context.currentTime + 0.5);
    oscillator.onended = () => void context.close();
  } catch {
    // Audio is optional and can be blocked by browser settings.
  }
}
