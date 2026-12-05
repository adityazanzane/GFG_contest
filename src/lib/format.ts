export function formatINR(value: number, fractionDigits = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  return (
    "₹" +
    safe.toLocaleString("en-IN", {
      maximumFractionDigits: fractionDigits,
      minimumFractionDigits: fractionDigits,
    })
  );
}

export function formatPercent(value: number, fractionDigits = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${(safe * 100).toFixed(fractionDigits)}%`;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}
