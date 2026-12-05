import {
  computeTax,
  NEW_STANDARD_DEDUCTION,
  OLD_STANDARD_DEDUCTION,
  type Regime,
  type TaxBreakdown,
} from "./tax";

export type City = "metro" | "nonMetro";

export interface SalaryInput {
  /** Annual cost to company, in rupees. */
  annualCtc: number;
  /** Basic salary as a fraction of CTC (0.3 - 0.6 is typical). */
  basicPercent: number;
  city: City;
  /** Annual variable pay that is part of CTC. */
  variablePay: number;
  age: number;
  regime: Regime;
  /** Monthly rent actually paid. */
  monthlyRent: number;
  /** Investments claimed under section 80C, excluding employee PF. */
  deduction80C: number;
  /** Health-insurance premium under section 80D. */
  deduction80D: number;
  /** Extra NPS contribution under section 80CCD(1B). */
  nps: number;
  /** Home-loan interest under section 24(b). */
  homeLoanInterest: number;
}

export const PROFESSIONAL_TAX = 2_400;
export const EMPLOYER_PF_RATE = 0.12;
export const GRATUITY_RATE = 0.0481;
export const MAX_80C = 150_000;
export const MAX_NPS = 50_000;
export const MAX_HOME_LOAN_INTEREST = 200_000;

export const DEFAULT_INPUT: SalaryInput = {
  annualCtc: 1_800_000,
  basicPercent: 0.4,
  city: "metro",
  variablePay: 0,
  age: 30,
  regime: "new",
  monthlyRent: 25_000,
  deduction80C: 0,
  deduction80D: 0,
  nps: 0,
  homeLoanInterest: 0,
};

export interface HraExemption {
  hraReceived: number;
  rentMinusTenPercentBasic: number;
  cityLimit: number;
  exempt: number;
  bindingRule: "actualHra" | "rentRule" | "cityLimit";
}

export interface CtcComponent {
  key: string;
  label: string;
  amount: number;
  tone: "basic" | "hra" | "special" | "retirement" | "variable";
}

export interface SalaryBreakdown {
  input: SalaryInput;
  basic: number;
  hra: number;
  specialAllowance: number;
  employerPf: number;
  gratuity: number;
  variablePay: number;
  grossSalary: number;
  employeePf: number;
  professionalTax: number;
  hraExemption: HraExemption;
  standardDeduction: number;
  eightyC: number;
  eightyD: number;
  npsDeduction: number;
  homeLoanDeduction: number;
  totalDeductions: number;
  taxableIncome: number;
  tax: TaxBreakdown;
  annualTakeHome: number;
  monthlyTakeHome: number;
  monthlyGross: number;
  monthlyTds: number;
  monthlyPf: number;
  monthlyProfessionalTax: number;
  components: CtcComponent[];
  employerContribution: number;
}

export interface RegimeComparison {
  newRegime: SalaryBreakdown;
  oldRegime: SalaryBreakdown;
  better: Regime;
  annualSavings: number;
  monthlySavings: number;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function roundRupee(n: number): number {
  return Math.round(n);
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

/**
 * HRA exemption under section 10(13A). Only the old regime allows it.
 * The exemption is the smallest of: actual HRA, rent minus 10% of basic,
 * and 50% (metro) or 40% (non-metro) of basic.
 */
export function computeHraExemption(
  basic: number,
  hraReceived: number,
  annualRent: number,
  city: City
): HraExemption {
  const cityLimit = (city === "metro" ? 0.5 : 0.4) * basic;
  const rentMinusTenPercentBasic = Math.max(0, annualRent - 0.1 * basic);
  const exempt = Math.max(0, Math.min(hraReceived, rentMinusTenPercentBasic, cityLimit));

  let bindingRule: HraExemption["bindingRule"] = "actualHra";
  if (exempt === rentMinusTenPercentBasic && rentMinusTenPercentBasic <= cityLimit) {
    bindingRule = "rentRule";
  } else if (exempt === cityLimit && cityLimit < rentMinusTenPercentBasic) {
    bindingRule = "cityLimit";
  }

  return {
    hraReceived: roundRupee(hraReceived),
    rentMinusTenPercentBasic: roundRupee(rentMinusTenPercentBasic),
    cityLimit: roundRupee(cityLimit),
    exempt: roundRupee(exempt),
    bindingRule,
  };
}

/**
 * Turn a CTC into its components the way a typical Indian offer letter does.
 * Employer PF and gratuity are part of CTC but are not paid monthly; the
 * special allowance absorbs whatever is left so the components add up to CTC.
 */
export function decomposeCtc(input: SalaryInput) {
  const annualCtc = Math.max(0, input.annualCtc);
  const basic = roundRupee(annualCtc * clamp(input.basicPercent, 0, 1));
  const hra = roundRupee(basic * (input.city === "metro" ? 0.5 : 0.4));
  const employerPf = roundRupee(basic * EMPLOYER_PF_RATE);
  const gratuity = roundRupee(basic * GRATUITY_RATE);
  const variablePay = roundRupee(
    clamp(input.variablePay, 0, maxVariablePay({ ...input, annualCtc }))
  );
  const specialAllowance = Math.max(
    0,
    roundRupee(annualCtc - basic - hra - employerPf - gratuity - variablePay)
  );
  const grossSalary = basic + hra + specialAllowance + variablePay;

  return {
    annualCtc,
    basic,
    hra,
    employerPf,
    gratuity,
    variablePay,
    specialAllowance,
    grossSalary,
    employerContribution: employerPf + gratuity,
  };
}

/**
 * Variable pay is part of CTC, so it cannot exceed what is left after basic,
 * HRA, employer PF and gratuity. Without this cap the components would add up
 * to more than the package itself.
 */
export function maxVariablePay(input: SalaryInput): number {
  const annualCtc = Math.max(0, input.annualCtc);
  const basic = roundRupee(annualCtc * clamp(input.basicPercent, 0, 1));
  const hra = roundRupee(basic * (input.city === "metro" ? 0.5 : 0.4));
  const employerPf = roundRupee(basic * EMPLOYER_PF_RATE);
  const gratuity = roundRupee(basic * GRATUITY_RATE);
  return Math.max(0, annualCtc - basic - hra - employerPf - gratuity);
}

export function computeSalary(input: SalaryInput): SalaryBreakdown {
  const parts = decomposeCtc(input);
  const annualRent = Math.max(0, input.monthlyRent) * 12;

  const employeePf = roundRupee(parts.basic * EMPLOYER_PF_RATE);
  const professionalTax = PROFESSIONAL_TAX;

  const hraExemption = computeHraExemption(
    parts.basic,
    parts.hra,
    annualRent,
    input.city
  );

  const standardDeduction =
    input.regime === "new" ? NEW_STANDARD_DEDUCTION : OLD_STANDARD_DEDUCTION;

  // Employee PF counts towards the 80C ceiling; extra investments add to it.
  const eightyC = Math.min(MAX_80C, employeePf + Math.max(0, input.deduction80C));
  const eightyD = Math.min(
    input.age >= 60 ? 50_000 : 25_000,
    Math.max(0, input.deduction80D)
  );
  const npsDeduction =
    input.regime === "old" ? Math.min(MAX_NPS, Math.max(0, input.nps)) : 0;
  const homeLoanDeduction =
    input.regime === "old"
      ? Math.min(MAX_HOME_LOAN_INTEREST, Math.max(0, input.homeLoanInterest))
      : 0;

  const totalDeductions =
    input.regime === "new"
      ? standardDeduction
      : standardDeduction +
        professionalTax +
        hraExemption.exempt +
        eightyC +
        eightyD +
        npsDeduction +
        homeLoanDeduction;

  const taxableIncome = Math.max(0, parts.grossSalary - totalDeductions);
  const tax = computeTax(taxableIncome, input.regime, input.age);

  const annualTakeHome = Math.max(
    0,
    parts.grossSalary - employeePf - professionalTax - tax.total
  );

  const allComponents: CtcComponent[] = [
    { key: "basic", label: "Basic", amount: parts.basic, tone: "basic" },
    { key: "hra", label: "HRA", amount: parts.hra, tone: "hra" },
    {
      key: "special",
      label: "Special allowance",
      amount: parts.specialAllowance,
      tone: "special",
    },
    {
      key: "retirement",
      label: "Employer PF + gratuity",
      amount: parts.employerPf + parts.gratuity,
      tone: "retirement",
    },
    {
      key: "variable",
      label: "Variable pay",
      amount: parts.variablePay,
      tone: "variable",
    },
  ];

  const components = allComponents.filter((component) => component.amount > 0);

  return {
    input,
    basic: parts.basic,
    hra: parts.hra,
    specialAllowance: parts.specialAllowance,
    employerPf: parts.employerPf,
    gratuity: parts.gratuity,
    variablePay: parts.variablePay,
    grossSalary: parts.grossSalary,
    employeePf,
    professionalTax,
    hraExemption,
    standardDeduction,
    eightyC,
    eightyD,
    npsDeduction,
    homeLoanDeduction,
    totalDeductions,
    taxableIncome,
    tax,
    annualTakeHome: roundRupee(annualTakeHome),
    monthlyTakeHome: roundRupee(annualTakeHome / 12),
    monthlyGross: roundRupee(parts.grossSalary / 12),
    monthlyTds: roundRupee(tax.total / 12),
    monthlyPf: roundRupee(employeePf / 12),
    monthlyProfessionalTax: roundRupee(professionalTax / 12),
    components,
    employerContribution: parts.employerContribution,
  };
}

export function compareRegimes(input: SalaryInput): RegimeComparison {
  const newRegime = computeSalary({ ...input, regime: "new" });
  const oldRegime = computeSalary({ ...input, regime: "old" });
  const better = newRegime.annualTakeHome >= oldRegime.annualTakeHome ? "new" : "old";
  const annualSavings = Math.abs(newRegime.annualTakeHome - oldRegime.annualTakeHome);

  return {
    newRegime,
    oldRegime,
    better,
    annualSavings: roundRupee(annualSavings),
    monthlySavings: roundRupee(annualSavings / 12),
  };
}

export { round2, roundRupee };
