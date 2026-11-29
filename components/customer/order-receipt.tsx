import type { Order } from "@/lib/types";
import { formatPrice } from "@/lib/format";

export function OrderReceipt({ order }: { order: Order }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between border-b border-dashed pb-2">
        <h3 className="text-base font-bold">Receipt</h3>
        <span className="rounded-full bg-ros-accent/10 px-2 py-0.5 text-[10px] font-bold text-ros-accent">
          {order.paymentMethod.toUpperCase()}
        </span>
      </div>

      <div className="space-y-2 text-sm">
        {order.items.map((it, idx) => (
          <div key={idx} className="flex items-start justify-between gap-3">
            <span className="min-w-0">
              <span className="font-medium">{it.name}</span>
              <span className="text-muted-foreground"> × {it.quantity}</span>
              {it.note ? (
                <span className="block truncate text-[11px] italic text-muted-foreground">“{it.note}”</span>
              ) : null}
            </span>
            <span className="shrink-0 font-medium">{formatPrice(it.lineTotal)}</span>
          </div>
        ))}

        <div className="space-y-2 border-t border-dashed pt-2.5">
          <Row label="Subtotal" value={formatPrice(order.subtotal)} />
          <Row label="Tax" value={formatPrice(order.tax)} />
          <Row label="Service Charge" value={formatPrice(order.serviceCharge)} />
          {order.discount > 0 && <Row label="Discount" value={`-${formatPrice(order.discount)}`} accent />}
        </div>

        <div className="flex items-center justify-between border-t border-dashed pt-2.5">
          <span className="text-base font-extrabold">Total</span>
          <span className="text-base font-extrabold text-ros-accent">{formatPrice(order.total)}</span>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl bg-muted/60 p-3 text-[11px]">
          <div>
            <p className="text-muted-foreground">Payment Method</p>
            <p className="font-semibold capitalize">{order.paymentMethod}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Payment Status</p>
            <p className="font-semibold capitalize">{order.paymentStatus}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`flex justify-between ${accent ? "text-emerald-600" : ""}`}>
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}