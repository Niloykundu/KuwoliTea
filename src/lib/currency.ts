export function formatINR(amount: number): string {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function applyDiscount(price: number, discountPercent?: number): number {
  const base = Number(price) || 0;
  const pct = Math.min(90, Math.max(0, Number(discountPercent) || 0));
  if (pct <= 0) return base;
  return Number((base * (1 - pct / 100)).toFixed(2));
}
