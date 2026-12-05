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

describe("CTC reconciliation boundaries", () => {
  it.each([1, 1_200_000, 50_000_000])(
    "keeps all components within CTC at metro basic 60%% for CTC %s",
    (annualCtc) => {
      const parts = decomposeCtc({
        ...DEFAULT_INPUT,
        annualCtc,
        basicPercent: 0.6,
        city: "metro",
        variablePay: annualCtc,
      });
      const componentTotal =
        parts.basic +
        parts.hra +
        parts.specialAllowance +
        parts.employerPf +
        parts.gratuity +
        parts.qualifyingDa +
        parts.employerNps +
        parts.variablePay;

      expect(componentTotal).toBe(parts.annualCtc);
      expect(parts.grossSalary + parts.employerContribution).toBe(parts.annualCtc);
    }
  );
});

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

describe("employer NPS under section 80CCD(2)", () => {
  it("keeps the zero-contribution baseline unchanged", () => {
    const result = computeSalary({ ...simple, employerNps: 0, qualifyingDa: 0 });
    expect(result).toMatchObject({
      employerNps: 0,
      employerNpsDeduction: 0,
      taxableIncome: 1_024_140,
      monthlyTakeHome: 85_395,
    });
    expect(computeSalary(DEFAULT_INPUT).monthlyTakeHome).toBe(122_045);
  });

  it("allows a capped employer contribution in the new regime", () => {
    const result = computeSalary({ ...simple, employerNps: 60_000 });
    expect(result).toMatchObject({
      employerNps: 60_000,
      employerNpsDeduction: 60_000,
      taxableIncome: 964_140,
      tax: { total: 0 },
      monthlyTakeHome: 80_395,
    });
  });

  it("deducts old-regime employer NPS and employee PF within 80C", () => {
    const result = computeSalary({ ...simple, regime: "old", employerNps: 60_000 });
    expect(result).toMatchObject({
      employerNpsDeduction: 60_000,
      eightyC: 72_000,
      taxableIncome: 914_740,
      tax: { total: 99_265.92 },
      monthlyTakeHome: 72_123,
    });
  });

  it("taxes the contribution above an other-employer old-regime cap", () => {
    const result = computeSalary({ ...simple, regime: "old", employerNps: 84_000 });
    expect(result).toMatchObject({
      employerNps: 84_000,
      employerNpsDeduction: 60_000,
      taxableIncome: 914_740,
      tax: { total: 99_265.92 },
      monthlyTakeHome: 70_123,
    });
  });

  it("uses the 14% old-regime cap for a government employer", () => {
    const result = computeSalary({
      ...simple,
      regime: "old",
      employerCategory: "government",
      employerNps: 84_000,
    });
    expect(result).toMatchObject({
      employerNpsDeduction: 84_000,
      taxableIncome: 890_740,
      tax: { total: 94_273.92 },
      monthlyTakeHome: 70_539,
    });
  });

  it("limits the new-regime deduction to 14% while leaving excess taxable", () => {
    const result = computeSalary({ ...simple, employerNps: 120_000 });
    expect(result).toMatchObject({
      employerNpsDeduction: 84_000,
      taxableIncome: 940_140,
      tax: { total: 0 },
      monthlyTakeHome: 75_395,
    });
  });

  it("includes qualifying DA in the salary cap and reconciles CTC", () => {
    const input = {
      ...simple,
      regime: "old" as const,
      qualifyingDa: 60_000,
      employerNps: 66_000,
    };
    const result = computeSalary(input);
    const parts = decomposeCtc(input);
    expect(result).toMatchObject({
      employerNpsDeduction: 66_000,
      taxableIncome: 908_740,
      tax: { total: 98_017.92 },
      grossSalary: 1_033_140,
      monthlyTakeHome: 71_727,
    });
    expect(parts.basic + parts.hra + parts.specialAllowance + parts.employerPf + parts.gratuity + parts.variablePay + parts.qualifyingDa + parts.employerNps).toBe(1_200_000);
  });
});
