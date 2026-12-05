import { computeSalary, type SalaryInput } from "./ctc";

export type OptimiserObjective = "takeHome" | "totalWealth";

export interface StructureOption {
  basicPercent: number;
  nps: number;
  monthlyTakeHome: number;
  annualTakeHome: number;
  retirement: number;
  totalWealth: number;
  regime: SalaryInput["regime"];
}

export interface OptimiserResult {
  objective: OptimiserObjective;
  baseline: StructureOption;
  best: StructureOption;
  monthlyGain: number;
  annualGain: number;
  /** True when the current structure already is the best one. */
  alreadyOptimal: boolean;
}

const BASIC_MIN = 0.3;
const BASIC_MAX = 0.6;
const BASIC_STEP = 0.005;

function toOption(input: SalaryInput, breakdown: ReturnType<typeof computeSalary>): StructureOption {
  const retirement =
    breakdown.employeePf +
    breakdown.employerPf +
    breakdown.gratuity +
    breakdown.employerNps;
  return {
    basicPercent: input.basicPercent,
    nps: input.nps,
    monthlyTakeHome: breakdown.monthlyTakeHome,
    annualTakeHome: breakdown.annualTakeHome,
    retirement,
    totalWealth: breakdown.annualTakeHome + retirement,
    regime: input.regime,
  };
}

function score(option: StructureOption, objective: OptimiserObjective): number {
  return objective === "takeHome" ? option.annualTakeHome : option.totalWealth;
}

/**
 * Sweep the legal-ish basic-salary band to find the split that maximises
 * either monthly cash or cash plus retirement savings. NPS is deliberately not
 * swept: a contribution is real money leaving your bank account, so it belongs
 * in the user's hands, not in an automatic "free tax cut".
 */
export function optimiseStructure(
  input: SalaryInput,
  objective: OptimiserObjective = "totalWealth"
): OptimiserResult {
  const baselineBreakdown = computeSalary(input);
  const baseline = toOption(input, baselineBreakdown);

  let best = baseline;
  let bestScore = score(baseline, objective);

  const steps = Math.round((BASIC_MAX - BASIC_MIN) / BASIC_STEP);
  for (let step = 0; step <= steps; step += 1) {
    const basicPercent = Number((BASIC_MIN + step * BASIC_STEP).toFixed(3));
    const candidateInput: SalaryInput = { ...input, basicPercent };
    const candidate = toOption(candidateInput, computeSalary(candidateInput));
    const candidateScore = score(candidate, objective);
    if (candidateScore > bestScore + 0.5) {
      best = candidate;
      bestScore = candidateScore;
    }
  }

  const annualGain = Math.max(0, Math.round(bestScore - score(baseline, objective)));

  return {
    objective,
    baseline,
    best,
    monthlyGain: Math.round(annualGain / 12),
    annualGain,
    alreadyOptimal: annualGain < 1,
  };
}
