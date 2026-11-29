/** Single source of truth for money display. Change this to match your restaurant. */
export const CURRENCY = "৳";

export function formatPrice(value: number, currency: string = CURRENCY): string {
  const n = Number.isFinite(value) ? value : 0;
  const withDecimals = Number.isInteger(n) ? n.toString() : n.toFixed(2);
  return `${currency}${withDecimals}`;
}