import { computeSalary, type SalaryInput } from "./ctc";

export interface NegotiationResult {
  targetMonthlyTakeHome: number;
  requiredCtc: number;
  increase: number;
  increasePercent: number;
  achievable: boolean;
}

export interface RaiseImpact {
  extraCtc: number;
  extraMonthlyTakeHome: number;
  extraAnnualTakeHome: number;
  /** Share of the raise that survives tax and PF. */
  retentionRate: number;
}

const SEARCH_CEILING = 100_000_000;

/**
 * Binary-search the CTC that produces a target monthly take-home, holding the
 * salary structure (basic %, city, rent, deductions) constant. Returns
 * `achievable: false` when even a very large CTC cannot reach the target.
 */
export function ctcForMonthlyTakeHome(
  input: SalaryInput,
  targetMonthlyTakeHome: number
): NegotiationResult {
  const target = Math.max(0, targetMonthlyTakeHome);
  const base = computeSalary(input);

  if (target <= base.monthlyTakeHome) {
    return {
      targetMonthlyTakeHome: target,
      requiredCtc: input.annualCtc,
      increase: 0,
      increasePercent: 0,
      achievable: true,
    };
  }

  let low = input.annualCtc;
  let high = Math.max(SEARCH_CEILING, input.annualCtc * 4);

  if (computeSalary({ ...input, annualCtc: high }).monthlyTakeHome < target) {
    const increase = high - input.annualCtc;
    return {
      targetMonthlyTakeHome: target,
      requiredCtc: high,
      increase,
      increasePercent:
        input.annualCtc > 0 ? (increase / input.annualCtc) * 100 : 0,
      achievable: false,
    };
  }

  for (let iteration = 0; iteration < 64; iteration += 1) {
    const mid = (low + high) / 2;
    if (computeSalary({ ...input, annualCtc: mid }).monthlyTakeHome >= target) {
      high = mid;
    } else {
      low = mid;
    }
  }

  const requiredCtc = Math.ceil(high / 1_000) * 1_000;
  const increase = Math.max(0, requiredCtc - input.annualCtc);

  return {
    targetMonthlyTakeHome: target,
    requiredCtc,
    increase,
    increasePercent: input.annualCtc > 0 ? (increase / input.annualCtc) * 100 : 0,
    achievable: true,
  };
}

/**
 * What a raise is actually worth. A ₹1 raise is not ₹1 in your pocket: PF and
 * slab tax take a cut, which is exactly the number recruiters leave out.
 */
export function raiseImpact(input: SalaryInput, extraCtc: number): RaiseImpact {
  const base = computeSalary(input);
  const raised = computeSalary({
    ...input,
    annualCtc: Math.max(0, input.annualCtc + extraCtc),
  });
  const extraAnnualTakeHome = Math.max(0, raised.annualTakeHome - base.annualTakeHome);
  const retentionRate = extraCtc > 0 ? extraAnnualTakeHome / extraCtc : 0;

  return {
    extraCtc: Math.max(0, extraCtc),
    extraMonthlyTakeHome: Math.round(extraAnnualTakeHome / 12),
    extraAnnualTakeHome: Math.round(extraAnnualTakeHome),
    retentionRate,
  };
}
