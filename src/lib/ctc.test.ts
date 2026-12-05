import { describe, it, expect } from "vitest";
import {
  compareRegimes,
  computeHraExemption,
  computeSalary,
  decomposeCtc,
  maxVariablePay,
  DEFAULT_INPUT,
  PROFESSIONAL_TAX,
  type SalaryInput,
} from "./ctc";

function approx(actual: number, expected: number, tolerance = 1) {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance);
}

const simple: SalaryInput = {
  ...DEFAULT_INPUT,
  annualCtc: 1_200_000,
  basicPercent: 0.5,
  city: "metro",
  monthlyRent: 0,
  deduction80C: 0,
  deduction80D: 0,
  nps: 0,
  homeLoanInterest: 0,
};

describe("decomposeCtc", () => {
  it("makes the components add up to CTC exactly", () => {
    const parts = decomposeCtc(DEFAULT_INPUT);
    expect(
      parts.basic +
        parts.hra +
        parts.specialAllowance +
        parts.employerPf +
        parts.gratuity +
        parts.variablePay
    ).toBe(parts.annualCtc);
  });

  it("treats employer PF and gratuity as CTC but not monthly gross", () => {
    const parts = decomposeCtc(DEFAULT_INPUT);
    expect(parts.grossSalary).toBe(
      parts.annualCtc - parts.employerPf - parts.gratuity
    );
  });
});

describe("computeHraExemption", () => {
  it("binds to rent minus 10% of basic when rent is the smallest claim", () => {
    const result = computeHraExemption(600_000, 300_000, 300_000, "metro");
    expect(result.exempt).toBe(240_000);
    expect(result.bindingRule).toBe("rentRule");
  });

  it("binds to the metro 50% limit when rent is high", () => {
    const result = computeHraExemption(600_000, 300_000, 900_000, "metro");
    expect(result.exempt).toBe(300_000);
    expect(result.bindingRule).toBe("cityLimit");
  });

  it("binds to the non-metro 40% limit", () => {
    const result = computeHraExemption(600_000, 300_000, 900_000, "nonMetro");
    expect(result.exempt).toBe(240_000);
    expect(result.bindingRule).toBe("cityLimit");
  });

  it("returns zero exemption when no rent is paid", () => {
    const result = computeHraExemption(600_000, 300_000, 0, "metro");
    expect(result.exempt).toBe(0);
  });
});

describe("computeSalary — new regime", () => {
  const result = computeSalary(simple);

  it("reports a monthly gross of ₹91,595", () => {
    expect(result.monthlyGross).toBe(91_595);
  });

  it("rebates tax away when taxable income is under ₹12,00,000", () => {
    expect(result.tax.total).toBe(0);
    approx(result.monthlyTakeHome, 85_395);
  });

  it("keeps taxable income below gross because of the standard deduction", () => {
    expect(result.taxableIncome).toBe(1_024_140);
    expect(result.standardDeduction).toBe(75_000);
  });

  it("does not allow 80C, 80D or HRA in the new regime", () => {
    expect(result.hraExemption.exempt).toBe(0);
    expect(result.totalDeductions).toBe(75_000);
  });

  it("satisfies the take-home identity", () => {
    approx(
      result.annualTakeHome,
      result.grossSalary -
        result.employeePf -
        PROFESSIONAL_TAX -
        result.tax.total
    );
  });
});

describe("computeSalary — TDS above the rebate limit", () => {
  it("withholds tax and PF from a ₹18 lakh CTC", () => {
    const result = computeSalary(DEFAULT_INPUT);
    expect(result.tax.total).toBeGreaterThan(0);
    approx(result.monthlyTakeHome, 122_045, 2);
    approx(result.monthlyTds, 10_469, 1);
  });
});

describe("regime comparison", () => {
  it("picks the old regime when rent and deductions are large", () => {
    const comparison = compareRegimes({
      ...DEFAULT_INPUT,
      annualCtc: 1_800_000,
      basicPercent: 0.4,
      monthlyRent: 40_000,
      deduction80C: 150_000,
      deduction80D: 25_000,
      nps: 50_000,
      homeLoanInterest: 200_000,
    });

    expect(comparison.better).toBe("old");
    expect(comparison.annualSavings).toBeGreaterThan(40_000);
  });

  it("picks the new regime for a high CTC with almost no deductions", () => {
    const comparison = compareRegimes({
      ...DEFAULT_INPUT,
      annualCtc: 3_000_000,
      basicPercent: 0.4,
      monthlyRent: 0,
      deduction80C: 0,
      deduction80D: 0,
      nps: 0,
      homeLoanInterest: 0,
    });

    expect(comparison.better).toBe("new");
    expect(comparison.annualSavings).toBeGreaterThan(0);
  });
});

describe("variable pay", () => {
  it("caps variable pay at what is left of CTC", () => {
    const input: SalaryInput = {
      ...DEFAULT_INPUT,
      annualCtc: 1_800_000,
      basicPercent: 0.4,
      variablePay: 1_800_000,
    };

    const parts = decomposeCtc(input);
    const cap = maxVariablePay(input);

    expect(parts.variablePay).toBe(cap);
    expect(parts.specialAllowance).toBe(0);
    expect(
      parts.basic +
        parts.hra +
        parts.specialAllowance +
        parts.employerPf +
        parts.gratuity +
        parts.variablePay
    ).toBe(1_800_000);
  });

  it("keeps gross plus employer contributions equal to CTC", () => {
    const input: SalaryInput = {
      ...DEFAULT_INPUT,
      annualCtc: 2_400_000,
      basicPercent: 0.5,
      variablePay: 300_000,
    };

    const parts = decomposeCtc(input);
    expect(parts.grossSalary + parts.employerPf + parts.gratuity).toBe(
      parts.annualCtc
    );
  });

  it("never reports take-home above CTC", () => {
    const breakdown = computeSalary({
      ...DEFAULT_INPUT,
      annualCtc: 1_800_000,
      variablePay: 1_800_000,
    });

    expect(breakdown.monthlyTakeHome).toBeLessThan(1_800_000 / 12);
  });
});
