import type { SalaryBreakdown } from "../lib/ctc";
import { formatINR } from "../lib/format";

export default function MoneyFlow({ breakdown }: { breakdown: SalaryBreakdown }) {
  return (
    <div className="money-flow" aria-label="How CTC becomes take-home">
      <div className="flow-node flow-node--start">
        <span>CTC</span>
        <strong>{formatINR(breakdown.input.annualCtc)}</strong>
      </div>

      <div className="flow-edge">
        <span>− employer PF − gratuity − employer NPS</span>
      </div>

      <div className="flow-node">
        <span>Gross salary</span>
        <strong>{formatINR(breakdown.grossSalary)}</strong>
      </div>

      <div className="flow-edge">
        <span>− PF − PT − TDS</span>
      </div>

      <div className="flow-node flow-node--end">
        <span>Take-home</span>
        <strong>{formatINR(breakdown.annualTakeHome)}</strong>
      </div>
    </div>
  );
}
