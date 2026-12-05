import { useMemo, useState } from "react";
import type { SalaryBreakdown, SalaryInput } from "../lib/ctc";
import { formatINR, formatPercent } from "../lib/format";
import { ctcForMonthlyTakeHome, raiseImpact } from "../lib/negotiator";
import {
  optimiseStructure,
  type OptimiserObjective,
} from "../lib/optimizer";

interface Props {
  input: SalaryInput;
  breakdown: SalaryBreakdown;
  onApply: (patch: Partial<SalaryInput>) => void;
}

export default function ToolsPanel({ input, breakdown, onApply }: Props) {
  const [target, setTarget] = useState(150_000);
  const [raise, setRaise] = useState(200_000);
  const [objective, setObjective] = useState<OptimiserObjective>("totalWealth");

  const negotiation = useMemo(
    () => ctcForMonthlyTakeHome(input, target),
    [input, target]
  );
  const impact = useMemo(() => raiseImpact(input, raise), [input, raise]);
  const optimiser = useMemo(
    () => optimiseStructure(input, objective),
    [input, objective]
  );

  const isCash = objective === "takeHome";
  const baselineValue = isCash
    ? optimiser.baseline.annualTakeHome
    : optimiser.baseline.totalWealth;
  const bestValue = isCash ? optimiser.best.annualTakeHome : optimiser.best.totalWealth;
  const gain = Math.max(0, bestValue - baselineValue);

  return (
    <section className="card">
      <header className="card__head">
        <div>
          <h2>Tools</h2>
          <p>Two questions every offer letter should answer.</p>
        </div>
      </header>

      <div className="tools-grid">
        <article className="tool">
          <h3>Counter-offer calculator</h3>
          <p>What CTC do you need to take home a given amount each month?</p>
          <label className="tool__field">
            <span>Target monthly take-home</span>
            <span className="field__input">
              <span className="field__prefix">₹</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                step={1_000}
                value={target}
                onChange={(event) => setTarget(Number(event.target.value) || 0)}
              />
            </span>
          </label>
          <div className="tool__result">
            <span>{negotiation.achievable ? "Ask for" : "Reachable ceiling"}</span>
            <strong>{formatINR(negotiation.requiredCtc)}</strong>
            <small>
              {!negotiation.achievable
                ? `Even ₹${formatINR(
                    negotiation.requiredCtc
                  )} CTC stays below ${formatINR(
                    negotiation.targetMonthlyTakeHome
                  )}/mo under these assumptions.`
                : negotiation.increase > 0
                  ? `+${formatINR(negotiation.increase)} (${formatPercent(
                      negotiation.increasePercent / 100
                    )}) on your current CTC`
                  : "Your current CTC already clears this target."}
            </small>
          </div>
          {!negotiation.achievable ? (
            <p className="note">
              Try a lower target. The search stops at ₹10 crore CTC.
            </p>
          ) : null}
        </article>

        <article className="tool">
          <h3>What a raise really pays</h3>
          <p>₹1 more CTC is not ₹1 more in your hand. Here is the gap.</p>
          <label className="tool__field">
            <span>Raise</span>
            <span className="field__input">
              <span className="field__prefix">₹</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                step={10_000}
                value={raise}
                onChange={(event) => setRaise(Number(event.target.value) || 0)}
              />
            </span>
          </label>
          <div className="tool__result">
            <span>Extra take-home</span>
            <strong>{formatINR(impact.extraMonthlyTakeHome)}/mo</strong>
            <small>
              You keep {formatPercent(impact.retentionRate)} of the raise after
              PF and tax.
            </small>
          </div>
        </article>

        <article className="tool tool--wide">
          <div className="tool__head">
            <div>
              <h3>Structure optimiser</h3>
              <p>Basic salary changes how much PF and tax you pay, and how much is left in cash.</p>
            </div>
            <div className="segmented segmented--compact" role="group" aria-label="Optimiser goal">
              <button
                type="button"
                className={`segmented__option ${
                  objective === "takeHome" ? "is-active" : ""
                }`}
                onClick={() => setObjective("takeHome")}
              >
                <span>More cash</span>
              </button>
              <button
                type="button"
                className={`segmented__option ${
                  objective === "totalWealth" ? "is-active" : ""
                }`}
                onClick={() => setObjective("totalWealth")}
              >
                <span>Cash + retirement</span>
              </button>
            </div>
          </div>

          <div className="tool__compare">
            <div>
              <span>Now</span>
              <strong>{formatINR(baselineValue)}</strong>
              <small>
                {Math.round(optimiser.baseline.basicPercent * 100)}% basic target ·{" "}
                {formatINR(optimiser.baseline.monthlyTakeHome)}/mo in hand
              </small>
            </div>
            <div className="is-best">
              <span>Optimised</span>
              <strong>{formatINR(bestValue)}</strong>
              <small>
                {Math.round(optimiser.best.basicPercent * 100)}% basic target ·{" "}
                {formatINR(optimiser.best.monthlyTakeHome)}/mo in hand
              </small>
            </div>
            <div>
              <span>{isCash ? "Cash gain" : "Total gain"}</span>
              <strong>+{formatINR(gain)}</strong>
              <small>{formatINR(Math.round(gain / 12))} more per month</small>
            </div>
          </div>

          <div className="tool__actions">
            <button
              type="button"
              className="primary-button"
              disabled={optimiser.alreadyOptimal}
              onClick={() =>
                onApply({
                  basicPercent: optimiser.best.basicPercent,
                  nps: optimiser.best.nps,
                })
              }
            >
              {optimiser.alreadyOptimal ? "Already optimised" : "Apply best structure"}
            </button>
            <span className="tool__hint">
              Moves the basic target between 30% and 60%. The actual basic may be capped
              so the CTC components fit the package; your NPS input is not swept.
            </span>
          </div>
          {!isCash ? (
            <p className="note">
              “Cash + retirement” counts employee PF, employer PF, gratuity and employer
              NPS as retirement value. It may lower your monthly take-home on
              purpose.
            </p>
          ) : null}
        </article>
      </div>

      <p className="note">
        Current monthly gross {formatINR(breakdown.monthlyGross)} · monthly TDS{" "}
        {formatINR(breakdown.monthlyTds)}.
      </p>
    </section>
  );
}
