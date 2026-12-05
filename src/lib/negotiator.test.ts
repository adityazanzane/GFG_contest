import { describe, it, expect } from "vitest";
import { ctcForMonthlyTakeHome, raiseImpact } from "./negotiator";
import { computeSalary, DEFAULT_INPUT } from "./ctc";

describe("ctcForMonthlyTakeHome", () => {
  const base = computeSalary(DEFAULT_INPUT);

  it("finds a CTC that actually delivers the target take-home", () => {
    const target = base.monthlyTakeHome + 10_000;
    const result = ctcForMonthlyTakeHome(DEFAULT_INPUT, target);

    expect(result.achievable).toBe(true);
    expect(result.requiredCtc).toBeGreaterThan(DEFAULT_INPUT.annualCtc);
    expect(result.increase).toBeGreaterThan(0);

    const achieved = computeSalary({
      ...DEFAULT_INPUT,
      annualCtc: result.requiredCtc,
    });
    expect(achieved.monthlyTakeHome).toBeGreaterThanOrEqual(target);
  });

  it("returns the current CTC when the target is already met", () => {
    const result = ctcForMonthlyTakeHome(
      DEFAULT_INPUT,
      base.monthlyTakeHome - 1_000
    );
    expect(result.requiredCtc).toBe(DEFAULT_INPUT.annualCtc);
    expect(result.increase).toBe(0);
  });

  it("reports unachievable targets instead of looping forever", () => {
    const result = ctcForMonthlyTakeHome(DEFAULT_INPUT, 50_000_000);
    expect(result.achievable).toBe(false);
  });

  it("stays finite when the starting CTC is zero", () => {
    const result = ctcForMonthlyTakeHome(
      { ...DEFAULT_INPUT, annualCtc: 0 },
      50_000_000
    );
    expect(result.achievable).toBe(false);
    expect(Number.isFinite(result.increasePercent)).toBe(true);
    expect(Number.isFinite(result.increase)).toBe(true);
  });
});

describe("raiseImpact", () => {
  it("shows that a raise is worth less than its headline value", () => {
    const impact = raiseImpact(DEFAULT_INPUT, 100_000);
    expect(impact.extraMonthlyTakeHome).toBeGreaterThan(0);
    expect(impact.extraAnnualTakeHome).toBeLessThan(100_000);
    expect(impact.retentionRate).toBeGreaterThan(0.5);
    expect(impact.retentionRate).toBeLessThan(1);
  });

  it("returns zero for a zero raise", () => {
    const impact = raiseImpact(DEFAULT_INPUT, 0);
    expect(impact.extraMonthlyTakeHome).toBe(0);
    expect(impact.retentionRate).toBe(0);
  });
});
