const steps = [
  { key: "pending_approval", label: "Order Placed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "preparing", label: "Preparing" },
  { key: "ready", label: "Ready" },
  { key: "served", label: "Served" },
];

const orderIndex: Record<string, number> = {
  pending_approval: 0,
  confirmed: 1,
  preparing: 2,
  ready: 3,
  served: 4,
  completed: 4,
  rejected: -1,
  cancelled: -1,
};

export function OrderProgressTracker({ status }: { status: string }) {
  const current = orderIndex[status] ?? 0;
  const rejected = status === "rejected" || status === "cancelled";

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between">
        {steps.map((s, i) => {
          const done = !rejected && i < current;
          const active = !rejected && i === current;
          return (
            <div key={s.key} className="flex flex-1 flex-col items-center">
              <div
                className={`flex size-8 items-center justify-center rounded-full text-xs font-bold ${
                  rejected
                    ? "bg-muted text-muted-foreground"
                    : done
                    ? "bg-emerald-600 text-white"
                    : active
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {i + 1}
              </div>
              <p
                className={`mt-1 text-center text-[10px] font-medium ${
                  active ? "text-primary" : done ? "text-emerald-600" : "text-muted-foreground"
                }`}
              >
                {s.label}
              </p>
              {i < steps.length - 1 && (
                <div className={`mt-4 hidden h-0.5 flex-1 ${done ? "bg-emerald-600" : "bg-muted"}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}