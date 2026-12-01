"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BadgeCheck, CircleAlert, ChefHat, RefreshCw, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatPrice } from "@/lib/format";

type ApprovalRequest = {
  _id: string;
  action: "create" | "update" | "delete";
  status: "pending" | "processing" | "approved" | "rejected";
  menuItemId: string | null;
  values: { name?: string; price?: number; category?: string; description?: string; image?: string } | null;
  dishSnapshot: { name?: string; price?: number; category?: string; description?: string; image?: string } | null;
  createdAt: string;
  reviewedAt: string | null;
  reviewNote: string;
};

type Filter = "pending" | "approved" | "rejected" | "all";

const filters: { id: Filter; label: string }[] = [
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "all", label: "All" },
];

export function AdminApprovals() {
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");
  const [filter, setFilter] = useState<Filter>("pending");
  const [rejectingId, setRejectingId] = useState("");
  const [rejectNote, setRejectNote] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/owner/menu-approvals", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load approval requests");
      setRequests(data.requests as ApprovalRequest[]);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load approval requests");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const first = window.setTimeout(() => void load(), 0);
    const poll = window.setInterval(() => void load(), 15_000);
    window.addEventListener("focus", load);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(poll);
      window.removeEventListener("focus", load);
    };
  }, [load]);

  const visible = useMemo(() => {
    const sorted = [...requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (filter === "all") return sorted;
    if (filter === "pending") return sorted.filter((item) => item.status === "pending" || item.status === "processing");
    return sorted.filter((item) => item.status === filter);
  }, [requests, filter]);

  const pendingCount = requests.filter((item) => item.status === "pending").length;

  const decide = async (id: string, decision: "approved" | "rejected", note = "") => {
    if (busyId) return;
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/owner/menu-approvals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, decision, note: note || undefined }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save the decision");
      setNotice(decision === "approved" ? "Change applied to the menu." : "Change rejected.");
      setRejectingId("");
      setRejectNote("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the decision");
      await load();
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-ros-accent uppercase">Owner approval queue</p>
          <h2 className="mt-1 text-lg font-extrabold tracking-tight md:text-xl">Menu change requests</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Managers propose dish changes here; approving applies them to the live menu.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={pendingCount ? "default" : "secondary"}>{pendingCount} pending</Badge>
          <Button variant="outline" size="sm" onClick={() => { setLoading(true); void load(); }}>
            <RefreshCw className={loading ? "animate-spin" : ""} /> Refresh
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 rounded-2xl border border-border/70 bg-card p-1 shadow-sm">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            aria-pressed={filter === item.id}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
              filter === item.id ? "bg-foreground text-background shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {item.label}
            <span className="ml-1.5 opacity-70">
              {item.id === "all"
                ? requests.length
                : item.id === "pending"
                  ? pendingCount
                  : requests.filter((req) => req.status === item.id).length}
            </span>
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <span className="flex items-center gap-2"><CircleAlert className="size-4 shrink-0" />{error}</span>
          <button type="button" onClick={() => setError("")} className="font-bold">Dismiss</button>
        </div>
      )}
      {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 dark:bg-emerald-300/10 dark:text-emerald-100">{notice}</p>}

      {loading && requests.length === 0 ? (
        <div className="grid gap-3 md:grid-cols-2">
          {[0, 1].map((index) => <div key={index} className="h-40 animate-pulse rounded-2xl border bg-card/70" />)}
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-muted">
            <BadgeCheck className="size-7 text-muted-foreground" />
          </div>
          <h2 className="mt-4 text-base font-bold">Nothing to review</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {filter === "pending" ? "No menu changes are waiting for your decision." : "No requests match this filter."}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {visible.map((request) => (
            <ApprovalCard
              key={request._id}
              request={request}
              busy={busyId === request._id}
              rejecting={rejectingId === request._id}
              rejectNote={rejectNote}
              onRejectNoteChange={setRejectNote}
              onStartReject={() => { setRejectingId(request._id); setRejectNote(""); }}
              onCancelReject={() => setRejectingId("")}
              onApprove={() => void decide(request._id, "approved")}
              onReject={(note) => void decide(request._id, "rejected", note)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ApprovalCard({
  request,
  busy,
  rejecting,
  rejectNote,
  onRejectNoteChange,
  onStartReject,
  onCancelReject,
  onApprove,
  onReject,
}: {
  request: ApprovalRequest;
  busy: boolean;
  rejecting: boolean;
  rejectNote: string;
  onRejectNoteChange: (value: string) => void;
  onStartReject: () => void;
  onCancelReject: () => void;
  onApprove: () => void;
  onReject: (note: string) => void;
}) {
  const proposed = request.action === "delete" ? request.dishSnapshot : (request.values ?? request.dishSnapshot);
  const name = proposed?.name || request.values?.name || request.dishSnapshot?.name || "Unnamed dish";
  const isPending = request.status === "pending";

  return (
    <Card className="border-border/70 shadow-sm">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 gap-3">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2 text-base font-bold">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-ros-accent/10 text-ros-accent">
              <ChefHat className="size-4" />
            </span>
            <span className="truncate">{name}</span>
          </CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            {new Date(request.createdAt).toLocaleString()}
            {request.reviewedAt && ` · reviewed ${new Date(request.reviewedAt).toLocaleString()}`}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <Badge variant="outline" className="capitalize">{request.action}</Badge>
          <ApprovalStatusBadge status={request.status} />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {proposed && request.action !== "delete" && (
          <dl className="space-y-1.5 rounded-xl bg-muted/60 p-3 text-sm">
            {typeof proposed.price === "number" && (
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Price</dt><dd className="font-semibold tabular-nums">{formatPrice(proposed.price)}</dd></div>
            )}
            {proposed.category && (
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Category</dt><dd className="font-semibold">{proposed.category}</dd></div>
            )}
            {proposed.description && (
              <div className="flex gap-3"><dt className="shrink-0 text-muted-foreground">Description</dt><dd className="line-clamp-3 text-right">{proposed.description}</dd></div>
            )}
          </dl>
        )}
        {request.action === "delete" && (
          <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
            Removes <span className="font-semibold">{name}</span> from the menu.
          </p>
        )}
        {request.reviewNote && (
          <p className="text-xs text-muted-foreground">Review note: {request.reviewNote}</p>
        )}

        {isPending && !rejecting && (
          <div className="flex gap-2">
            <Button className="flex-1" onClick={onApprove} disabled={busy}>
              <ThumbsUp /> Approve
            </Button>
            <Button variant="outline" className="flex-1" onClick={onStartReject} disabled={busy}>
              <ThumbsDown /> Reject
            </Button>
          </div>
        )}
        {isPending && rejecting && (
          <div className="space-y-2">
            <Textarea
              value={rejectNote}
              onChange={(event) => onRejectNoteChange(event.target.value)}
              maxLength={500}
              placeholder="Reason for rejecting (optional)"
              className="min-h-20"
            />
            <div className="flex gap-2">
              <Button variant="destructive" className="flex-1" onClick={() => onReject(rejectNote)} disabled={busy}>
                {busy ? "Saving…" : "Confirm rejection"}
              </Button>
              <Button variant="ghost" onClick={onCancelReject} disabled={busy}>
                <X /> Cancel
              </Button>
            </div>
          </div>
        )}
        {request.status === "processing" && (
          <p className="text-xs text-muted-foreground">This request is being processed…</p>
        )}
      </CardContent>
    </Card>
  );
}

function ApprovalStatusBadge({ status }: { status: ApprovalRequest["status"] }) {
  const styles = {
    pending: "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200",
    processing: "bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-200",
    approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200",
    rejected: "bg-red-100 text-red-800 dark:bg-red-400/15 dark:text-red-200",
  }[status];
  return <Badge variant="secondary" className={`capitalize ${styles}`}>{status}</Badge>;
}
