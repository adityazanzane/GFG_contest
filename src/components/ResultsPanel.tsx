import type { SalaryBreakdown } from "../lib/ctc";
import { formatINR, formatPercent } from "../lib/format";
import MoneyFlow from "./MoneyFlow";

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="stat">
      <span className="stat__label">{label}</span>
      <strong className="stat__value">{value}</strong>
      <span className="stat__note">{note}</span>
    </div>
  );
}

export default function ResultsPanel({ breakdown }: { breakdown: SalaryBreakdown }) {
  const ctc = breakdown.input.annualCtc;
  const effectiveOnGross =
    breakdown.grossSalary > 0 ? breakdown.tax.total / breakdown.grossSalary : 0;
  const keepRate = ctc > 0 ? breakdown.annualTakeHome / ctc : 0;

  return (
    <section className="card results" id="breakdown">
      <div className="results__hero">
        <div>
          <span className="eyebrow">Monthly take-home</span>
          <div className="results__big">{formatINR(breakdown.monthlyTakeHome)}</div>
          <p className="results__sub">
            {formatINR(breakdown.annualTakeHome)} a year ·{" "}
            {formatINR(breakdown.monthlyGross)} gross per month
            <span className="results__fineprint">
              before voluntary 80C / 80D / NPS / home-loan outflows
            </span>
          </p>
          <p className="results__keep">
            You keep <strong>{Math.round(keepRate * 100)} paise</strong> of every
            ₹1 of CTC.
          </p>
        </div>
        <div className="results__rate">
          <span>Tax on gross</span>
          <strong>{formatPercent(effectiveOnGross)}</strong>
          <small>{formatINR(breakdown.tax.total)} a year</small>
        </div>
      </div>

      <div className="stat-grid">
        <Stat label="Monthly gross" value={formatINR(breakdown.monthlyGross)} note="before deductions" />
        <Stat label="TDS" value={formatINR(breakdown.monthlyTds)} note="income tax" />
        <Stat label="Employee PF" value={formatINR(breakdown.monthlyPf)} note="12% of basic" />
        <Stat
          label="Professional tax"
          value={formatINR(breakdown.monthlyProfessionalTax)}
          note="state levy"
        />
      </div>

      <MoneyFlow breakdown={breakdown} />

      <div className="composition">
        <div className="composition__head">
          <h3>Where your CTC goes</h3>
          <span>{formatINR(ctc)} total</span>
        </div>
        <div className="composition__bar" role="img" aria-label="How CTC is split">
          {breakdown.components.map((component) => {
            const share = ctc > 0 ? (component.amount / ctc) * 100 : 0;
            return (
              <span
                key={component.key}
                className={`tone-${component.tone}`}
                style={{ width: `${share}%` }}
                title={`${component.label}: ${formatINR(component.amount)}`}
              />
            );
          })}
        </div>
        <ul className="composition__legend">
          {breakdown.components.map((component) => {
            const share = ctc > 0 ? (component.amount / ctc) * 100 : 0;
            return (
              <li key={component.key}>
                <span className={`swatch tone-${component.tone}`} />
                <span className="composition__name">{component.label}</span>
                <strong>{formatINR(component.amount)}</strong>
                <em>{share.toFixed(1)}%</em>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="annual-strip">
        <div>
          <span>Annual take-home</span>
          <strong>{formatINR(breakdown.annualTakeHome)}</strong>
        </div>
        <div>
          <span>Income tax</span>
          <strong>{formatINR(breakdown.tax.total)}</strong>
        </div>
        <div>
          <span>PF + gratuity</span>
          <strong>
            {formatINR(
              breakdown.employeePf + breakdown.employerPf + breakdown.gratuity
            )}
          </strong>
        </div>
      </div>
    </section>
  );
}
