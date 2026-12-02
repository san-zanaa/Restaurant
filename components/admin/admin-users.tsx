"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CircleAlert, Plus, RefreshCw, ShieldCheck, UserPlus, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { USER_ROLES, type UserRole } from "@/lib/roles";

type AdminUser = {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  emailVerified: boolean;
  createdAt: string;
  activeSessions: number;
};

function roleLabel(role: string) {
  return role === "waiter" ? "Staff" : role;
}

const roleStyles: Record<string, string> = {
  admin: "bg-ros-accent/15 text-ros-accent",
  manager: "bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-200",
  owner: "bg-violet-100 text-violet-800 dark:bg-violet-400/15 dark:text-violet-200",
  waiter: "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200",
  customer: "bg-slate-100 text-slate-700 dark:bg-slate-400/15 dark:text-slate-200",
};

export function AdminUsers({ currentUserId }: { currentUserId?: string }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "customer" as UserRole });

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/users", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load accounts");
      setUsers(data.users as AdminUser[]);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load accounts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return users;
    return users.filter((user) => user.name.toLowerCase().includes(query) || user.email.toLowerCase().includes(query) || roleLabel(user.role).toLowerCase().includes(query));
  }, [users, search]);

  async function patch(body: Record<string, unknown>, id: string) {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not change the role");
      setNotice("Role updated. That account was signed out everywhere.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not change the role");
      await load();
    } finally {
      setBusyId("");
    }
  }

  async function createAccount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyId) return;
    setBusyId("new");
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create the account");
      setNotice(`Account ${data.email} created as ${roleLabel(data.role)}.`);
      setForm({ name: "", email: "", password: "", role: "customer" });
      setCreating(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create the account");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-ros-accent uppercase">Administration</p>
          <h2 className="mt-1 text-lg font-extrabold tracking-tight md:text-xl">Users & roles</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Accounts hold a single role: admin passes every guard, manager runs operations, owner reviews menu changes, staff serve tables.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email or role…" className="w-56" />
          <Button variant="outline" onClick={() => void load()}><RefreshCw className={loading ? "animate-spin" : ""} /> Refresh</Button>
          <Button onClick={() => setCreating((open) => !open)}>
            {creating ? <X /> : <UserPlus />} {creating ? "Cancel" : "New account"}
          </Button>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <span className="flex items-center gap-2"><CircleAlert className="size-4 shrink-0" />{error}</span>
          <button type="button" onClick={() => setError("")} className="font-bold">Dismiss</button>
        </div>
      )}
      {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 dark:bg-emerald-300/10 dark:text-emerald-100">{notice}</p>}

      {creating && (
        <Card className="border-border/70 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base font-bold">Create an account</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={(event) => void createAccount(event)} className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="new-user-name">Name</Label>
                <Input id="new-user-name" required maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-user-email">Email</Label>
                <Input id="new-user-email" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-user-password">Password</Label>
                <Input id="new-user-password" type="password" required minLength={8} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-user-role">Role</Label>
                <select
                  id="new-user-role"
                  value={form.role}
                  onChange={(event) => setForm({ ...form, role: event.target.value as UserRole })}
                  className="select w-full bg-background"
                >
                  {USER_ROLES.map((role) => <option key={role} value={role}>{roleLabel(role)}</option>)}
                </select>
              </div>
              <div className="md:col-span-2 xl:col-span-4">
                <Button type="submit" disabled={busyId === "new"}>
                  <Plus /> {busyId === "new" ? "Creating…" : "Create account"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="border-border/70 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-base font-bold">
            <span>Accounts ({visible.length})</span>
            <ShieldCheck className="size-4 text-muted-foreground" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading && users.length === 0 ? (
            <p role="status" className="py-6 text-center text-sm text-muted-foreground">Loading accounts…</p>
          ) : visible.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No accounts match your search.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-4 font-semibold">Account</th>
                    <th className="py-2 pr-4 font-semibold">Role</th>
                    <th className="py-2 pr-4 font-semibold">Sessions</th>
                    <th className="py-2 pr-4 font-semibold">Created</th>
                    <th className="py-2 text-right font-semibold">Change role</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((user) => {
                    const isSelf = Boolean(currentUserId) && user._id === currentUserId;
                    return (
                      <tr key={user._id} className="border-b border-border/50 last:border-0">
                        <td className="py-3 pr-4">
                          <p className="font-semibold">{user.name || "—"}</p>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant="secondary" className={`capitalize ${roleStyles[user.role] ?? ""}`}>{roleLabel(user.role)}</Badge>
                        </td>
                        <td className="py-3 pr-4 tabular-nums text-muted-foreground">{user.activeSessions}</td>
                        <td className="py-3 pr-4 text-muted-foreground">
                          {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}
                        </td>
                        <td className="py-3 text-right">
                          <select
                            value={user.role}
                            disabled={isSelf || Boolean(busyId)}
                            aria-label={`Role for ${user.name || user.email}`}
                            onChange={(event) => {
                              const next = event.target.value as UserRole;
                              if (next === user.role) return;
                              const confirmed = window.confirm(
                                `Change ${user.name || user.email} from "${roleLabel(user.role)}" to "${roleLabel(next)}"?\n\nTheir sessions will be signed out immediately.`,
                              );
                              if (confirmed) void patch({ id: user._id, role: next }, user._id);
                              else event.target.value = user.role;
                            }}
                            className="select select-sm w-36 bg-background disabled:opacity-50"
                          >
                            {USER_ROLES.map((role) => <option key={role} value={role}>{roleLabel(role)}</option>)}
                          </select>
                          {isSelf && <p className="mt-1 text-[11px] text-muted-foreground">your account</p>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
