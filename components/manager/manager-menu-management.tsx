"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowLeft, Pencil, Plus, Trash2, X } from "lucide-react";
import Link from "next/link";
import { Dialog } from "@base-ui/react/dialog";
import { MenuImage } from "@/components/customer/menu-image";
import { DishPrice } from "@/components/customer/dish-price";
import { defaultOffer, dishPrice, validOfferPercent } from "@/lib/dish-price";
import { formatPrice } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ActionNotice } from "@/components/ui/action-notice";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

type Dish = { _id: string; name: string; price: number; categoryName: string; description: string; image: string; displayImage: string; isAvailable: boolean; offerActive: boolean; offerPercent: number };
type MenuChange = { _id: string; action: "create" | "update" | "delete"; status: "pending" | "approved" | "rejected" | "processing"; dishName: string; createdAt: string; reviewedAt: string | null; reviewNote: string };
type DishForm = Pick<Dish, "name" | "price" | "categoryName" | "description" | "image">;
const emptyForm: DishForm = { name: "", price: 0, categoryName: "", description: "", image: "" };

export function ManagerMenuManagement({
  backHref = "/manager/manage",
  backLabel = "Management",
  eyebrow = "Manager",
  directDelete = false,
  offerEndpoint = "/api/manager/manage/menu",
}: {
  backHref?: string;
  backLabel?: string;
  eyebrow?: string;
  directDelete?: boolean;
  offerEndpoint?: string;
}) {
  const [items, setItems] = useState<Dish[]>([]);
  const [changes, setChanges] = useState<MenuChange[]>([]);
  const [form, setForm] = useState<DishForm>(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Dish | null>(null);
  const [saveError, setSaveError] = useState("");
  const editTrigger = useRef<HTMLButtonElement>(null);
  const descriptionId = useId();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/manager/manage/menu", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load menu.");
      setItems(data.items);
      setChanges(data.changes ?? []);
      setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load menu."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    const firstLoad = window.setTimeout(() => void load(), 0);
    const refresh = window.setInterval(() => void load(), 15_000);
    window.addEventListener("focus", load);
    return () => {
      window.clearTimeout(firstLoad);
      window.clearInterval(refresh);
      window.removeEventListener("focus", load);
    };
  }, [load]);

  const groupedItems = useMemo(() => {
    const groups = new Map<string, Dish[]>();
    for (const item of items) groups.set(item.categoryName, [...(groups.get(item.categoryName) ?? []), item]);
    return Array.from(groups.entries());
  }, [items]);

  function openAdd() { setEditingId(""); setForm(emptyForm); setFormOpen(true); setSaveError(""); }
  function openEdit(dish: Dish, trigger: HTMLButtonElement) {
    editTrigger.current = trigger;
    setEditingId(dish._id);
    setForm({ name: dish.name, price: dish.price, categoryName: dish.categoryName, description: dish.description, image: dish.image });
    setFormOpen(true); setSaveError("");
  }

  async function saveDish(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    setBusy(true); setSaveError(""); setNotice("");
    try {
      const response = await fetch("/api/manager/manage/menu", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, category: form.categoryName, price: Number(form.price), ...(editingId ? { id: editingId } : {}) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save dish.");
      setNotice("Dish change sent to the owner for approval.");
      setFormOpen(false); await load();
    } catch (e) { setSaveError(e instanceof Error ? e.message : "Could not save dish."); }
    finally { setBusy(false); }
  }

  async function updateAvailability(dish: Dish, isAvailable: boolean) {
    setItems((current) => current.map((item) => item._id === dish._id ? { ...item, isAvailable } : item));
    try {
      const response = await fetch("/api/manager/manage/menu", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: dish._id, isAvailable }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update availability.");
    } catch (e) { setItems((current) => current.map((item) => item._id === dish._id ? { ...item, isAvailable: !isAvailable } : item)); setError(e instanceof Error ? e.message : "Could not update availability."); }
  }

  async function deleteDish(dish: Dish) {
    setError("");
    try {
      const response = await fetch("/api/manager/manage/menu", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: dish._id }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not delete dish.");
      if (data.deleted) {
        setItems((current) => current.filter((item) => item._id !== dish._id));
        setNotice(`${dish.name} deleted.`);
      } else {
        setNotice("Dish removal sent to the owner for approval.");
      }
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not delete dish."); }
    finally { setDeleteTarget(null); }
  }

  const dishForm = (
    <form onSubmit={(event) => void saveDish(event)} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Dish name" value={form.name} onChange={(name) => setForm((value) => ({ ...value, name }))} required />
        <Field label="Price" type="number" min="0" step="0.01" value={String(form.price)} onChange={(price) => setForm((value) => ({ ...value, price: Number(price) }))} required />
        <Field label="Category" value={form.categoryName} onChange={(categoryName) => setForm((value) => ({ ...value, categoryName }))} required />
        <Field label="Image link" value={form.image} onChange={(image) => setForm((value) => ({ ...value, image }))} placeholder="Unsplash/Pexels URL or /images/menu/..." required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={descriptionId}>Description</Label>
        <Textarea id={descriptionId} value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} maxLength={1000} className="min-h-20" />
      </div>
      {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
      <div className="flex justify-end gap-2">
        {editingId && (
          <Dialog.Close render={<Button type="button" variant="outline" disabled={busy} />}>Cancel</Dialog.Close>
        )}
        <Button type="submit" disabled={busy} className={editingId ? undefined : "w-full"}>{busy ? "Saving..." : editingId ? "Save changes" : "Add dish"}</Button>
      </div>
    </form>
  );

  return (
    <div className="space-y-4">
      <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground"><ArrowLeft className="size-4" /> {backLabel}</Link>
      <header>
        <p className="text-xs font-bold tracking-widest text-ros-accent uppercase">{eyebrow}</p>
        <h1 className="mt-1 text-xl font-extrabold">Menu</h1>
        <p className="mt-1 text-sm text-muted-foreground">Add, edit, or remove dishes and set availability.</p>
      </header>
      {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      <ActionNotice message={notice} onDismiss={() => setNotice("")} />
      <Button type="button" onClick={openAdd} disabled={busy} className="w-full"><Plus className="size-4" /> Add dish</Button>
      {formOpen && !editingId && (
        <Card className="border-border/70 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-bold">Add dish</CardTitle>
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => setFormOpen(false)} disabled={busy} aria-label="Close form"><X className="size-4" /></Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {dishForm}
          </CardContent>
        </Card>
      )}
      {changes.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold">Owner approval requests</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {changes.map((change) => (
              <Card key={change._id} className="border-border/70 shadow-sm">
                <CardContent className="flex items-center justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{change.dishName}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{change.action} · {new Date(change.createdAt).toLocaleString()}</p>
                    {change.reviewNote && <p className="mt-1 text-xs text-muted-foreground">{change.reviewNote}</p>}
                  </div>
                  <Badge variant="secondary" className={`shrink-0 capitalize ${change.status === "approved" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200" : change.status === "rejected" ? "bg-red-100 text-red-800 dark:bg-red-400/15 dark:text-red-200" : "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200"}`}>{change.status}</Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}
      {groupedItems.map(([category, dishes]) => (
        <section key={category} className="space-y-3">
          <h2 className="text-base font-bold">{category}</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {dishes.map((dish) => (
              <Card key={dish._id} className="border-border/70 shadow-sm">
                <CardContent className="flex gap-3 p-3">
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted">
                    <MenuImage src={dish.displayImage} alt={dish.name} sizes="80px" />
                    {!dish.isAvailable && <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-[9px] font-bold text-white">SOLD OUT</span>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-bold">{dish.name}</p>
                      <p className="text-right text-sm font-bold text-ros-accent"><DishPrice dish={dish} /></p>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{dish.description}</p>
                    <div className="mt-2 flex items-center justify-between gap-2 text-xs font-medium">
                      <span className="text-muted-foreground">Status</span>
                      <button type="button" role="switch" aria-checked={dish.isAvailable} aria-label={`Availability for ${dish.name}`} onClick={() => void updateAvailability(dish, !dish.isAvailable)} className={`inline-flex min-h-8 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${dish.isAvailable ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 focus-visible:ring-emerald-500 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-200 dark:hover:bg-emerald-400/20" : "border-red-200 bg-red-50 text-red-800 hover:bg-red-100 focus-visible:ring-red-500 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-200 dark:hover:bg-red-400/20"}`}>
                        <span>{dish.isAvailable ? "Available" : "Sold Out"}</span>
                        <span aria-hidden="true" className={`relative h-4 w-7 shrink-0 rounded-full transition-colors ${dish.isAvailable ? "bg-emerald-600" : "bg-red-600"}`}><span className={`absolute left-0.5 top-0.5 size-3 rounded-full bg-white shadow-sm transition-transform ${dish.isAvailable ? "translate-x-3" : "translate-x-0"}`} /></span>
                      </button>
                    </div>
                    <OfferControl dish={dish} endpoint={offerEndpoint} onSaved={(offerActive, offerPercent) => {
                      setItems(current => current.map(item => item._id === dish._id ? { ...item, offerActive, offerPercent } : item));
                    }} />
                    <div className="mt-2 flex gap-2">
                      <Button type="button" variant="outline" size="sm" aria-haspopup="dialog" onClick={(event) => openEdit(dish, event.currentTarget)}><Pencil className="size-3.5" /> Edit</Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => setDeleteTarget(dish)} className="text-destructive"><Trash2 className="size-3.5" /> {directDelete ? "Delete" : "Request delete"}</Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ))}
      {loading && items.length === 0 ? <p role="status" className="rounded-2xl border border-dashed bg-card/60 p-6 text-center text-sm text-muted-foreground">Loading dishes…</p> : items.length === 0 && <p className="rounded-2xl border border-dashed bg-card/60 p-6 text-center text-sm text-muted-foreground">No dishes found.</p>}
      <Dialog.Root
        open={formOpen && Boolean(editingId)}
        onOpenChange={(open, event) => {
          if (busy) event.cancel();
          else setFormOpen(open);
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 isolate z-50 bg-black/10 transition-opacity duration-100 supports-backdrop-filter:backdrop-blur-xs data-starting-style:opacity-0 data-ending-style:opacity-0" />
          <Dialog.Popup
            finalFocus={editTrigger}
            className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border bg-popover p-5 text-popover-foreground shadow-xl transition-opacity data-starting-style:opacity-0 data-ending-style:opacity-0 sm:p-6"
          >
            <Dialog.Title className="pr-10 text-lg font-semibold">Edit dish</Dialog.Title>
            <Dialog.Description className="mt-1 mb-4 text-sm text-muted-foreground">
              Update the dish details and submit them for approval.
            </Dialog.Description>
            <Dialog.Close render={<Button type="button" variant="ghost" size="icon-sm" disabled={busy} className="absolute top-4 right-4" />} aria-label="Close edit dialog">
              <X className="size-4" />
            </Dialog.Close>
            {dishForm}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {directDelete
                ? "This will permanently remove the dish from the menu. This action cannot be undone."
                : "This will send a deletion request to the owner for approval."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteTarget && void deleteDish(deleteTarget)} disabled={busy} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {busy ? "Deleting…" : directDelete ? "Delete" : "Request delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function OfferControl({ dish, endpoint, onSaved }: {
  dish: Dish;
  endpoint: string;
  onSaved: (active: boolean, percent: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const savedPercent = dish.offerPercent ?? defaultOffer.offerPercent;
  const percent = Number(draft ?? savedPercent);

  async function save(offerActive: boolean, offerPercent: number) {
    if (saving || !validOfferPercent(offerPercent)) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: dish._id, offerActive, offerPercent }),
      });
      if (!response.ok) throw new Error((await response.json()).error || "Could not save offer.");
      onSaved(offerActive, offerPercent);
      setDraft(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save offer.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-2 space-y-2 text-xs">
      <label className="flex min-h-8 items-center justify-between gap-2 font-medium">
        Offer
        <input type="checkbox" role="switch" aria-label={`Offer for ${dish.name}`} className="toggle toggle-sm"
          checked={dish.offerActive} disabled={saving} onChange={e => void save(e.target.checked, savedPercent)} />
      </label>
      {dish.offerActive && (
        <form className="flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); void save(true, percent); }}>
          <label className="grid gap-1">
            Percent off
            <Input type="number" min={1} max={90} step="any" required className="w-20" disabled={saving}
              value={draft ?? savedPercent} onChange={e => setDraft(e.target.value)} />
          </label>
          <Button size="sm" variant="outline" type="submit" disabled={saving || !validOfferPercent(percent) || percent === savedPercent}>Save</Button>
          {validOfferPercent(percent) && <span className="w-full">Offer price {formatPrice(dishPrice({ ...dish, offerPercent: percent }))}</span>}
        </form>
      )}
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </div>
  );
}

function Field({ label, value, onChange, type = "text", required = false, min, step, placeholder }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; min?: string; step?: string; placeholder?: string }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} required={required} type={type} min={min} step={step} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </div>
  );
}
