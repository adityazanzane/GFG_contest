/**
 * Income-tax rules for salaried individuals, FY 2025-26 (AY 2026-27).
 *
 * These tables are data, not logic: when the Finance Act changes, update the
 * constants here and the tests in tax.test.ts pin the new numbers. Everything
 * below is pure and deterministic so the same engine can be reused for the
 * "what if" simulator.
 */

export type Regime = "new" | "old";
export type AgeBand = "under60" | "senior" | "superSenior";

export interface Slab {
  /** Upper bound of the slab. The last slab uses Infinity. */
  upTo: number;
  rate: number;
}

export interface TaxBreakdown {
  regime: Regime;
  taxableIncome: number;
  slabTax: number;
  rebate: number;
  surcharge: number;
  surchargeRelief: boolean;
  marginalRelief: boolean;
  cess: number;
  total: number;
  effectiveRate: number;
}

/** New regime slabs (default regime since FY 2023-24). */
export const NEW_SLABS: Slab[] = [
  { upTo: 400_000, rate: 0 },
  { upTo: 800_000, rate: 0.05 },
  { upTo: 1_200_000, rate: 0.1 },
  { upTo: 1_600_000, rate: 0.15 },
  { upTo: 2_000_000, rate: 0.2 },
  { upTo: 2_400_000, rate: 0.25 },
  { upTo: Infinity, rate: 0.3 },
];

/** Old regime slabs, which keep the higher basic-exemption limits by age. */
export const OLD_SLABS: Record<AgeBand, Slab[]> = {
  under60: [
    { upTo: 250_000, rate: 0 },
    { upTo: 500_000, rate: 0.05 },
    { upTo: 1_000_000, rate: 0.2 },
    { upTo: Infinity, rate: 0.3 },
  ],
  senior: [
    { upTo: 300_000, rate: 0 },
    { upTo: 500_000, rate: 0.05 },
    { upTo: 1_000_000, rate: 0.2 },
    { upTo: Infinity, rate: 0.3 },
  ],
  superSenior: [
    { upTo: 500_000, rate: 0 },
    { upTo: 1_000_000, rate: 0.2 },
    { upTo: Infinity, rate: 0.3 },
  ],
};

export const NEW_REBATE_LIMIT = 1_200_000;
export const NEW_REBATE_MAX = 60_000;
export const OLD_REBATE_LIMIT = 500_000;
export const OLD_REBATE_MAX = 12_500;
export const CESS_RATE = 0.04;
export const NEW_STANDARD_DEDUCTION = 75_000;
export const OLD_STANDARD_DEDUCTION = 50_000;

const SURCHARGE_TIERS = [
  { over: 5_000_000, rate: 0.1 },
  { over: 10_000_000, rate: 0.15 },
  { over: 20_000_000, rate: 0.25 },
  { over: 50_000_000, rate: 0.37 },
];

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function ageBand(age: number): AgeBand {
  if (age >= 80) return "superSenior";
  if (age >= 60) return "senior";
  return "under60";
}

export function slabsFor(regime: Regime, age: number): Slab[] {
  return regime === "new" ? NEW_SLABS : OLD_SLABS[ageBand(age)];
}

/** Progressive tax before rebate, surcharge and cess. */
export function slabTax(income: number, slabs: Slab[]): number {
  if (!Number.isFinite(income) || income <= 0) return 0;
  let tax = 0;
  let lower = 0;
  for (const slab of slabs) {
    if (income <= lower) break;
    const taxableInSlab = Math.min(income, slab.upTo) - lower;
    tax += taxableInSlab * slab.rate;
    lower = slab.upTo;
  }
  return round2(tax);
}

/** Surcharge rate that applies strictly above a threshold. */
export function surchargeRate(income: number, regime: Regime): number {
  const tier = applicableTier(income);
  if (!tier) return 0;
  // The new regime caps surcharge at 25%; 37% survives only in the old regime.
  return regime === "new" ? Math.min(tier.rate, 0.25) : tier.rate;
}

function applicableTier(income: number) {
  const crossed = SURCHARGE_TIERS.filter((tier) => income > tier.over);
  return crossed.length ? crossed[crossed.length - 1] : null;
}

/**
 * Surcharge with marginal relief. Without relief a small income increase can
 * push the whole tax bill up by more than the extra income.
 */
function applySurcharge(income: number, baseTax: number, regime: Regime, age: number): {
  surcharge: number;
  relief: boolean;
} {
  const rate = surchargeRate(income, regime);
  if (rate === 0) return { surcharge: 0, relief: false };

  const tier = applicableTier(income);
  if (!tier) return { surcharge: 0, relief: false };

  const previousRate = (() => {
    const index = SURCHARGE_TIERS.indexOf(tier);
    const previous = SURCHARGE_TIERS[index - 1];
    if (!previous) return 0;
    return regime === "new" ? Math.min(previous.rate, 0.25) : previous.rate;
  })();

  const taxAtThreshold = slabTax(tier.over, slabsFor(regime, age));
  const ceiling = taxAtThreshold * (1 + previousRate) + (income - tier.over);
  const raw = baseTax * (1 + rate);
  if (raw > ceiling) {
    return { surcharge: round2(Math.max(0, ceiling - baseTax)), relief: true };
  }
  return { surcharge: round2(baseTax * rate), relief: false };
}

/**
 * Full tax for a taxable income. Rebate, marginal relief, surcharge and cess
 * are applied in the same order the Income-tax Department does.
 */
export function computeTax(taxableIncome: number, regime: Regime, age = 30): TaxBreakdown {
  const income = Math.max(0, taxableIncome);
  const baseTax = slabTax(income, slabsFor(regime, age));
  const { surcharge, relief: surchargeRelief } = applySurcharge(income, baseTax, regime, age);

  let rebate = 0;
  if (regime === "new" && income <= NEW_REBATE_LIMIT) {
    rebate = Math.min(baseTax + surcharge, NEW_REBATE_MAX);
  } else if (regime === "old" && income <= OLD_REBATE_LIMIT) {
    rebate = Math.min(baseTax + surcharge, OLD_REBATE_MAX);
  }

  let afterRebate = Math.max(0, baseTax + surcharge - rebate);
  let marginalRelief = false;

  // Section 87A marginal relief: just above the new-regime rebate limit the tax
  // cannot exceed the income earned above that limit.
  if (regime === "new" && income > NEW_REBATE_LIMIT) {
    const ceiling = income - NEW_REBATE_LIMIT;
    if (afterRebate > ceiling) {
      afterRebate = ceiling;
      marginalRelief = true;
    }
  }

  const cess = round2(afterRebate * CESS_RATE);
  const total = round2(afterRebate + cess);

  return {
    regime,
    taxableIncome: round2(income),
    slabTax: baseTax,
    rebate: round2(rebate),
    surcharge,
    surchargeRelief,
    marginalRelief,
    cess,
    total,
    effectiveRate: income > 0 ? total / income : 0,
  };
}
