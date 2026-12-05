import { describe, it, expect } from "vitest";
import { computeTax, slabTax, NEW_SLABS, OLD_SLABS } from "./tax";

function approx(actual: number, expected: number, tolerance = 0.02) {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
}

describe("slabTax", () => {
  it("charges nothing below the first taxable slab", () => {
    expect(slabTax(400_000, NEW_SLABS)).toBe(0);
  });

  it("applies each slab progressively rather than one flat rate", () => {
    // 0-4L nil, 4-8L at 5% = 20,000, 8-10L at 10% = 20,000.
    approx(slabTax(1_000_000, NEW_SLABS), 40_000);
  });
});

describe("FY 2025-26 slab table snapshot", () => {
  it("pins every slab breakpoint and rate until the test is reviewed", () => {
    expect(NEW_SLABS).toEqual([
      { upTo: 400_000, rate: 0 },
      { upTo: 800_000, rate: 0.05 },
      { upTo: 1_200_000, rate: 0.1 },
      { upTo: 1_600_000, rate: 0.15 },
      { upTo: 2_000_000, rate: 0.2 },
      { upTo: 2_400_000, rate: 0.25 },
      { upTo: Infinity, rate: 0.3 },
    ]);
    expect(OLD_SLABS).toEqual({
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
    });
  });
});

describe("computeTax — new regime, FY 2025-26", () => {
  it("gives a full section 87A rebate at ₹12,00,000 taxable income", () => {
    const result = computeTax(1_200_000, "new");
    expect(result.slabTax).toBe(60_000);
    expect(result.rebate).toBe(60_000);
    expect(result.total).toBe(0);
  });

  it("uses marginal relief just above ₹12,00,000 instead of a tax cliff", () => {
    const result = computeTax(1_200_001, "new");
    expect(result.marginalRelief).toBe(true);
    approx(result.total, 1.04);
  });

  it("computes tax at ₹19,25,000 taxable income", () => {
    const result = computeTax(1_925_000, "new");
    approx(result.slabTax, 185_000);
    approx(result.cess, 7_400);
    approx(result.total, 192_400);
  });

  it("computes tax at ₹29,25,000 taxable income", () => {
    const result = computeTax(2_925_000, "new");
    approx(result.slabTax, 457_500);
    approx(result.cess, 18_300);
    approx(result.total, 475_800);
  });

  it("caps the new-regime surcharge at 25%", () => {
    // A ₹6 crore income would attract 37% in the old regime but only 25% here.
    const result = computeTax(60_000_000, "new");
    expect(result.surcharge / result.slabTax).toBeLessThanOrEqual(0.25 + 0.0001);
  });
});

describe("computeTax — old regime", () => {
  it("gives the section 87A rebate up to ₹5,00,000", () => {
    const result = computeTax(500_000, "old");
    expect(result.slabTax).toBe(12_500);
    expect(result.rebate).toBe(12_500);
    expect(result.total).toBe(0);
  });

  it("computes tax at ₹6,00,000 taxable income", () => {
    const result = computeTax(600_000, "old");
    approx(result.slabTax, 32_500);
    approx(result.cess, 1_300);
    approx(result.total, 33_800);
  });

  it("gives senior citizens a higher basic exemption", () => {
    // Senior slab: nil up to 3L, 5% from 3L to 5L => 10,000, rebated away.
    const result = computeTax(500_000, "old", 65);
    expect(result.slabTax).toBe(10_000);
    expect(result.total).toBe(0);
  });

  it("applies surcharge with marginal relief just above ₹50,00,000", () => {
    const result = computeTax(5_010_000, "old");
    expect(result.surchargeRelief).toBe(true);
    approx(result.surcharge, 7_000);
    approx(result.total, 1_375_400);
  });

  it("uses the old-regime slabs with the right breakpoints", () => {
    expect(slabTax(1_000_000, OLD_SLABS.under60)).toBe(112_500);
    expect(slabTax(1_000_000, OLD_SLABS.senior)).toBe(110_000);
    expect(slabTax(1_000_000, OLD_SLABS.superSenior)).toBe(100_000);
  });
});
