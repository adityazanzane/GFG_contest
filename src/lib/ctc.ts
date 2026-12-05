import {
  computeTax,
  NEW_STANDARD_DEDUCTION,
  OLD_STANDARD_DEDUCTION,
  type Regime,
  type TaxBreakdown,
} from "./tax";

export type City = "metro" | "nonMetro";
export type EmployerCategory = "government" | "other";

export interface SalaryInput {
  /** Annual cost to company, in rupees. */
  annualCtc: number;
  /** Basic salary as a fraction of CTC (0.3 - 0.6 is typical). */
  basicPercent: number;
  city: City;
  /** Annual variable pay that is part of CTC. */
  variablePay: number;
  /** Annual dearness allowance qualifying for the 80CCD(2) salary limit. */
  qualifyingDa: number;
  /** Annual employer contribution to NPS, included in CTC. */
  employerNps: number;
  /** Employer category used for the old-regime 80CCD(2) limit. */
  employerCategory: EmployerCategory;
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
  qualifyingDa: 0,
  employerNps: 0,
  employerCategory: "other",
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
  qualifyingDa: number;
  employerNps: number;
  employerNpsDeduction: number;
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

/** CTC components fixed by basic salary before optional allocations. */
interface CtcBase {
  annualCtc: number;
  basic: number;
  hra: number;
  employerPf: number;
  gratuity: number;
  remaining: number;
}

interface Allocations {
  qualifyingDa: number;
  employerNps: number;
  variablePay: number;
}

function ctcBase(input: SalaryInput): CtcBase {
  const annualCtc = roundRupee(Math.max(0, input.annualCtc));
  const desiredBasic = roundRupee(annualCtc * clamp(input.basicPercent, 0, 1));
  const hraRate = input.city === "metro" ? 0.5 : 0.4;
  const fixedComponents = (basic: number) =>
    basic +
    roundRupee(basic * hraRate) +
    roundRupee(basic * EMPLOYER_PF_RATE) +
    roundRupee(basic * GRATUITY_RATE);

  // Keep mandatory salary-structure components inside CTC, including when a
  // high metro basic percentage makes basic + HRA + PF + gratuity exceed it.
  let low = 0;
  let high = desiredBasic;
  while (low < high) {
    const candidate = Math.ceil((low + high) / 2);
    if (fixedComponents(candidate) <= annualCtc) low = candidate;
    else high = candidate - 1;
  }

  const basic = low;
  const hra = roundRupee(basic * hraRate);
  const employerPf = roundRupee(basic * EMPLOYER_PF_RATE);
  const gratuity = roundRupee(basic * GRATUITY_RATE);
  return {
    annualCtc,
    basic,
    hra,
    employerPf,
    gratuity,
    remaining: Math.max(0, annualCtc - basic - hra - employerPf - gratuity),
  };
}

function allocationsFor(input: SalaryInput, base: CtcBase): Allocations {
  const qualifyingDa = roundRupee(clamp(input.qualifyingDa, 0, base.remaining));
  const employerNps = roundRupee(
    clamp(input.employerNps, 0, Math.max(0, base.remaining - qualifyingDa))
  );
  const variablePay = roundRupee(
    clamp(
      input.variablePay,
      0,
      Math.max(0, base.remaining - qualifyingDa - employerNps)
    )
  );
  return { qualifyingDa, employerNps, variablePay };
}

/** Maximum qualifying DA available after the other entered CTC components. */
export function maxQualifyingDa(input: SalaryInput): number {
  const base = ctcBase(input);
  return Math.max(
    0,
    base.remaining - Math.max(0, input.employerNps) - Math.max(0, input.variablePay)
  );
}

/** Maximum employer NPS contribution available within the entered CTC. */
export function maxEmployerNps(input: SalaryInput): number {
  const base = ctcBase(input);
  return Math.max(
    0,
    base.remaining - Math.max(0, input.qualifyingDa) - Math.max(0, input.variablePay)
  );
}

/** Maximum variable pay available after DA and employer NPS allocations. */
export function maxVariablePay(input: SalaryInput): number {
  const base = ctcBase(input);
  return Math.max(
    0,
    base.remaining - Math.max(0, input.qualifyingDa) - Math.max(0, input.employerNps)
  );
}

/** Normalize user-entered CTC allocations against the package remainder. */
export function normalizeSalaryInput(input: SalaryInput): SalaryInput {
  const base = ctcBase(input);
  return {
    ...input,
    annualCtc: base.annualCtc,
    ...allocationsFor(input, base),
  };
}

/**
 * Convert CTC into cash salary and employer-paid retirement components.
 * Employer PF, gratuity and employer NPS are included in CTC but excluded from
 * cash gross. Special allowance balances the remaining package.
 */
export function decomposeCtc(input: SalaryInput) {
  const base = ctcBase(input);
  const allocations = allocationsFor(input, base);
  const specialAllowance = Math.max(
    0,
    roundRupee(
      base.remaining -
        allocations.qualifyingDa -
        allocations.employerNps -
        allocations.variablePay
    )
  );
  const grossSalary =
    base.basic +
    allocations.qualifyingDa +
    base.hra +
    specialAllowance +
    allocations.variablePay;

  return {
    annualCtc: base.annualCtc,
    basic: base.basic,
    hra: base.hra,
    employerPf: base.employerPf,
    gratuity: base.gratuity,
    ...allocations,
    specialAllowance,
    grossSalary,
    employerContribution:
      base.employerPf + base.gratuity + allocations.employerNps,
  };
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
  const npsSalary = parts.basic + parts.qualifyingDa;
  const npsCapRate =
    input.regime === "new" || input.employerCategory === "government" ? 0.14 : 0.1;
  const employerNpsDeduction = round2(
    Math.min(parts.employerNps, npsSalary * npsCapRate)
  );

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
      ? standardDeduction + employerNpsDeduction
      : standardDeduction +
        professionalTax +
        hraExemption.exempt +
        eightyC +
        eightyD +
        npsDeduction +
        homeLoanDeduction +
        employerNpsDeduction;

  const taxableIncome = Math.max(
    0,
    parts.grossSalary + parts.employerNps - totalDeductions
  );
  const tax = computeTax(taxableIncome, input.regime, input.age);

  const annualTakeHome = Math.max(
    0,
    parts.grossSalary - employeePf - professionalTax - tax.total
  );

  const allComponents: CtcComponent[] = [
    { key: "basic", label: "Basic", amount: parts.basic, tone: "basic" },
    { key: "hra", label: "HRA", amount: parts.hra, tone: "hra" },
    {
      key: "qualifyingDa",
      label: "Qualifying DA",
      amount: parts.qualifyingDa,
      tone: "basic",
    },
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
      key: "employerNps",
      label: "Employer NPS",
      amount: parts.employerNps,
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
    qualifyingDa: parts.qualifyingDa,
    employerNps: parts.employerNps,
    employerNpsDeduction,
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
