import { describe, it, expect } from "vitest";
import { optimiseStructure } from "./optimizer";
import { DEFAULT_INPUT, computeSalary } from "./ctc";

describe("optimiseStructure", () => {
  it("maximises monthly cash by keeping basic at the bottom of the band", () => {
    const result = optimiseStructure(DEFAULT_INPUT, "takeHome");
    expect(result.best.basicPercent).toBeLessThanOrEqual(0.305);
    expect(result.best.monthlyTakeHome).toBeGreaterThanOrEqual(
      result.baseline.monthlyTakeHome
    );
  });

  it("maximises cash plus retirement by using the top of the basic band", () => {
    const result = optimiseStructure(DEFAULT_INPUT, "totalWealth");
    expect(result.best.basicPercent).toBeGreaterThanOrEqual(0.595);
    expect(result.best.totalWealth).toBeGreaterThanOrEqual(
      result.baseline.totalWealth
    );
  });

  it("reports no gain when the current structure is already optimal", () => {
    const atTop = { ...DEFAULT_INPUT, basicPercent: 0.6 };
    const result = optimiseStructure(atTop, "totalWealth");
    expect(result.alreadyOptimal).toBe(true);
    expect(result.annualGain).toBe(0);
  });

  it("keeps retirement contributions consistent with the breakdown", () => {
    const result = optimiseStructure(DEFAULT_INPUT, "totalWealth");
    const breakdown = computeSalary({
      ...DEFAULT_INPUT,
      basicPercent: result.best.basicPercent,
      nps: result.best.nps,
    });
    expect(result.best.retirement).toBe(
      breakdown.employeePf +
        breakdown.employerPf +
        breakdown.gratuity +
        breakdown.employerNps
    );
  });

  it("counts employer NPS in retirement value without sweeping it", () => {
    const input = { ...DEFAULT_INPUT, employerNps: 60_000 };
    const result = optimiseStructure(input, "totalWealth");
    const breakdown = computeSalary({
      ...input,
      basicPercent: result.best.basicPercent,
    });
    expect(result.best.retirement).toBe(
      breakdown.employeePf +
        breakdown.employerPf +
        breakdown.gratuity +
        breakdown.employerNps
    );
    expect(result.best.nps).toBe(input.nps);
  });
});
