import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

export function OrderSummary({
  subtotal,
  tax,
  serviceCharge,
  discount,
  total,
  className,
}: {
  subtotal: number;
  tax: number;
  serviceCharge: number;
  discount: number;
  total: number;
  className?: string;
}) {
  return (
    <div className={cn("rounded-2xl border border-border/70 bg-card p-4 shadow-sm", className)}>
      <h3 className="mb-3 text-base font-bold">Order Summary</h3>
      <div className="space-y-2.5 text-sm">
        <Row label="Subtotal" value={formatPrice(subtotal)} />
        <Row label="Tax" value={formatPrice(tax)} />
        <Row label="Service Charge" value={formatPrice(serviceCharge)} />
        {discount > 0 && <Row label="Discount" value={`-${formatPrice(discount)}`} accent />}
        <div className="mt-1 flex items-center justify-between border-t border-dashed pt-3">
          <span className="text-base font-extrabold">Total</span>
          <span className="text-lg font-extrabold text-ros-accent">{formatPrice(total)}</span>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={cn("flex justify-between", accent && "text-emerald-600")}>
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}