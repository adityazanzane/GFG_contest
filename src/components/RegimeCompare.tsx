import type { RegimeComparison } from "../lib/ctc";
import { formatINR, formatPercent } from "../lib/format";

export default function RegimeCompare({
  comparison,
}: {
  comparison: RegimeComparison;
}) {
  const rows = [
    { key: "new" as const, label: "New regime", data: comparison.newRegime },
    { key: "old" as const, label: "Old regime", data: comparison.oldRegime },
  ];

  return (
    <section className="card">
      <header className="card__head">
        <div>
          <h2>New vs old regime</h2>
          <p>Same CTC and inputs; each regime applies its own deduction rules.</p>
        </div>
        <span className="badge badge--good">
          {formatINR(comparison.annualSavings)}/yr better
        </span>
      </header>

      <div className="regime-grid">
        {rows.map((row) => {
          const best = comparison.better === row.key;
          return (
            <article key={row.key} className={`regime ${best ? "regime--best" : ""}`}>
              {best ? <span className="regime__tag">Best for you</span> : null}
              <h3>{row.label}</h3>
              <div className="regime__take">
                {formatINR(row.data.monthlyTakeHome)}
                <span>/mo</span>
              </div>
              <dl>
                <div>
                  <dt>Annual tax</dt>
                  <dd>{formatINR(row.data.tax.total)}</dd>
                </div>
                <div>
                  <dt>Taxable income</dt>
                  <dd>{formatINR(row.data.taxableIncome)}</dd>
                </div>
                <div>
                  <dt>Tax on gross</dt>
                  <dd>
                    {formatPercent(
                      row.data.grossSalary > 0
                        ? row.data.tax.total / row.data.grossSalary
                        : 0
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Deductions used</dt>
                  <dd>{formatINR(row.data.totalDeductions)}</dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>
    </section>
  );
}
