"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Plus, RefreshCw, Utensils, Users, X } from "lucide-react";
import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ActionNotice } from "@/components/ui/action-notice";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

type Section = "tables" | "staff";
type Row = { _id: string; number?: string; name: string; phone?: string; active?: boolean; status?: string; createdAt?: string; lastLogin?: string | null; confirmedToday?: number; codeStatus?: string; codeExpiresAt?: string | null };

export function ManagerManagementPage({
  section,
  backHref = "/manager/manage",
  backLabel = "Management",
  eyebrow = "Manager",
}: {
  section: Section;
  backHref?: string;
  backLabel?: string;
  eyebrow?: string;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<Row | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", number: "" });
  const config = {
    tables: { icon: Utensils, endpoint: "/api/manager/manage/tables", heading: "Tables", description: "Add or remove restaurant tables." },
    staff: { icon: Users, endpoint: "/api/manager/manage/staff", heading: "Staff", description: "Manage staff and onboarding codes." },
  }[section];
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(config.endpoint, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not load this section.");
      setRows(section === "tables" ? data.tables : data.staff);
      setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load this section."); }
    finally { setLoading(false); }
  }, [config.endpoint, section]);
  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, [load]);

  async function request(method: "POST" | "PATCH", body: Record<string, unknown>, selectStaff?: Row) {
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(config.endpoint, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not save changes.");
      setNotice(data.code ? `One-time onboarding code: ${data.code} (expires ${new Date(data.expiresAt).toLocaleString()}).` : section === "tables" ? (method === "POST" ? "Table added." : "Table removed.") : "Saved.");
      if (section === "tables" && method === "PATCH") {
        setRows((current) => current.filter((row) => row.number !== data.number && row._id !== body.id));
      }
      await load();
      if (body.action === "remove") setSelectedStaff(null);
      else if (selectStaff) setSelectedStaff({
        ...selectStaff,
        status: body.action === "disable" ? "disabled" : body.action === "enable" ? "active" : selectStaff.status,
        ...(body.action === "reset" && data.expiresAt ? { codeStatus: "active", codeExpiresAt: data.expiresAt } : {}),
      });
      if (method === "POST") { setForm({ name: "", phone: "", number: "" }); setAddOpen(false); }
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save changes."); }
    finally { setBusy(false); }
  }

  const Icon = config.icon;
  return (
    <div className="space-y-4">
      <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground"><ArrowLeft className="size-4" /> {backLabel}</Link>
      <header>
        <p className="text-xs font-bold tracking-widest text-ros-accent uppercase">{eyebrow}</p>
        <h1 className="mt-1 text-xl font-extrabold">{section === "staff" ? "Staff" : config.heading}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{config.description}</p>
      </header>
      {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      <ActionNotice message={notice} onDismiss={() => setNotice("")} />
      <Button type="button" onClick={() => setAddOpen((open) => !open)} className="w-full">
        <Plus className="size-4" /> {section === "tables" ? "Add table" : "Add staff member"}
      </Button>
      {addOpen && (
        <Card className="border-border/70 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-bold">{section === "tables" ? "Add table" : "Add staff member"}</CardTitle>
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => setAddOpen(false)} aria-label="Close form"><X className="size-4" /></Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <form onSubmit={(event) => { event.preventDefault(); void request("POST", section === "tables" ? { number: form.number, name: form.name || `Table ${form.number}` } : { name: form.name, phone: form.phone }); }} className="space-y-3">
              {section === "tables" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Table number" value={form.number} onChange={(number) => setForm({ ...form, number })} placeholder="For example T9" required />
                  <Field label="Display name" value={form.name} onChange={(name) => setForm({ ...form, name })} placeholder="Optional" />
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Staff name" value={form.name} onChange={(name) => setForm({ ...form, name })} required />
                  <Field label="Phone number" value={form.phone} onChange={(phone) => setForm({ ...form, phone })} required />
                </div>
              )}
              <Button type="submit" disabled={busy} className="w-full">{section === "tables" ? "Add table" : "Create onboarding code"}</Button>
            </form>
          </CardContent>
        </Card>
      )}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">{section === "tables" ? "All tables" : "Staff list"}</h2>
          <Button variant="outline" size="icon-sm" disabled={loading || busy} onClick={() => void load()} aria-label="Refresh"><RefreshCw className="size-4" /></Button>
        </div>
        {loading ? (
          <p role="status" className="rounded-2xl border border-dashed bg-card/60 p-6 text-center text-sm text-muted-foreground">Loading…</p>
        ) : !rows.length ? (
          <p className="rounded-2xl border border-dashed bg-card/60 p-6 text-center text-sm text-muted-foreground">Nothing to show yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map((row) => (
              <Card key={row._id} className="border-border/70 shadow-sm">
                <CardContent className="p-4">
                  {section === "tables" ? (
                    <div className="flex items-center gap-3">
                      <span className="flex size-10 items-center justify-center rounded-xl bg-ros-accent/10 text-ros-accent"><Icon className="size-5" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold">{row.name}</span>
                        <span className="text-xs text-muted-foreground">{row.number} · {row.active ? "Active" : "Removed"}</span>
                      </span>
                      <Button variant="outline" size="sm" disabled={busy || loading} onClick={() => void request("PATCH", { id: row._id, active: false })}>Remove</Button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setSelectedStaff(row)} className="flex w-full items-center gap-3 text-left">
                      <span className="flex size-10 items-center justify-center rounded-full bg-ros-accent/10 text-sm font-bold text-ros-accent">{row.name.trim()[0]?.toUpperCase() || "W"}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">{row.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">{row.phone || "No phone"}</span>
                      </span>
                      <Badge variant="secondary" className="capitalize">{row.status === "invited" ? "Active" : row.status}</Badge>
                    </button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
      {selectedStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-3" onClick={() => setSelectedStaff(null)}>
          <Card role="dialog" aria-modal="true" aria-labelledby="waiter-profile-title" onClick={(event) => event.stopPropagation()} className="w-full max-w-md space-y-4 p-5 shadow-xl">
            <CardHeader className="p-0">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle id="waiter-profile-title" className="text-lg font-extrabold">{selectedStaff.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">{selectedStaff.phone || "No phone number"}</p>
                </div>
                <Button type="button" variant="ghost" size="icon-sm" onClick={() => setSelectedStaff(null)} aria-label="Close profile"><X className="size-4" /></Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 p-0">
              <div className="space-y-2 rounded-xl bg-muted/60 p-3 text-sm">
                <p>Date added: {formatDate(selectedStaff.createdAt)}</p>
                <p>Status: <span className="capitalize">{selectedStaff.status === "invited" ? "Active" : selectedStaff.status}</span></p>
                <p>Last login: {selectedStaff.lastLogin ? formatDate(selectedStaff.lastLogin) : "Never"}</p>
                <p>Orders confirmed today: {selectedStaff.confirmedToday ?? 0}</p>
                <p>Onboarding code: <span className="capitalize">{selectedStaff.codeStatus || "Unused"}</span>{selectedStaff.codeExpiresAt && <span> · Expires {formatDate(selectedStaff.codeExpiresAt)}</span>}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {selectedStaff.status === "disabled" ? (
                  <Button disabled={busy} onClick={() => void request("PATCH", { id: selectedStaff._id, action: "enable" }, selectedStaff)} variant="outline">Enable</Button>
                ) : (
                  <Button disabled={busy || selectedStaff.status === "removed"} onClick={() => void request("PATCH", { id: selectedStaff._id, action: "disable" }, selectedStaff)} variant="outline" className="disabled:opacity-40">Disable</Button>
                )}
                <Button disabled={busy || selectedStaff.status === "removed"} onClick={() => { if (window.confirm("Are you sure?")) void request("PATCH", { id: selectedStaff._id, action: "remove" }, selectedStaff); }} variant="outline" className="text-destructive">Remove</Button>
                <Button disabled={busy || selectedStaff.status === "removed"} onClick={() => void request("PATCH", { id: selectedStaff._id, action: "reset" }, selectedStaff)} variant="outline" className="col-span-2">Reset code</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

function Field({ label, value, onChange, placeholder, required = false }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input required={required} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </div>
  );
}

function formatDate(value?: string | null) { if (!value) return "Not available"; const date = new Date(value); return Number.isNaN(date.getTime()) ? "Not available" : new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeStyle: "short" }).format(date); }
