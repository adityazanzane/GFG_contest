import type { SalaryBreakdown } from "../lib/ctc";
import { slabsFor } from "../lib/tax";
import { formatINR, formatPercent } from "../lib/format";

export default function SlabTable({ breakdown }: { breakdown: SalaryBreakdown }) {
  const slabs = slabsFor(breakdown.input.regime, breakdown.input.age);
  let lower = 0;
  const rows = slabs
    .map((slab) => {
      const taxableInSlab = Math.max(
        0,
        Math.min(breakdown.taxableIncome, slab.upTo) - lower
      );
      const tax = taxableInSlab * slab.rate;
      const row = {
        lower,
        upper: slab.upTo,
        rate: slab.rate,
        taxableInSlab,
        tax,
      };
      lower = slab.upTo;
      return row;
    })
    .filter((row) => row.taxableInSlab > 0);

  const maxTax = Math.max(1, ...rows.map((row) => row.tax));

  return (
    <section className="card">
      <header className="card__head">
        <div>
          <h2>Slab by slab</h2>
          <p>
            {breakdown.input.regime === "new" ? "New" : "Old"} regime · taxable{" "}
            {formatINR(breakdown.taxableIncome)}
          </p>
        </div>
      </header>

      {rows.length === 0 ? (
        <p className="empty">
          No taxable income after deductions. That usually means a full rebate.
        </p>
      ) : (
        <div className="slab-list">
          {rows.map((row) => (
            <div className="slab" key={row.lower}>
              <div className="slab__top">
                <span>
                  {formatINR(row.lower)} –{" "}
                  {Number.isFinite(row.upper) ? formatINR(row.upper) : "above"}
                </span>
                <strong>{formatPercent(row.rate, 0)}</strong>
              </div>
              <div className="slab__track">
                <span style={{ width: `${(row.tax / maxTax) * 100}%` }} />
              </div>
              <div className="slab__bottom">
                <span>{formatINR(row.taxableInSlab)} taxed</span>
                <strong>{formatINR(row.tax)}</strong>
              </div>
            </div>
          ))}
        </div>
      )}

      <dl className="summary">
        <div>
          <dt>Slab tax</dt>
          <dd>{formatINR(breakdown.tax.slabTax)}</dd>
        </div>
        <div>
          <dt>87A rebate</dt>
          <dd className="is-negative">− {formatINR(breakdown.tax.rebate)}</dd>
        </div>
        <div>
          <dt>Surcharge</dt>
          <dd>
            {formatINR(breakdown.tax.surcharge)}
            {breakdown.tax.surchargeRelief ? (
              <span className="mini-tag">marginal relief</span>
            ) : null}
          </dd>
        </div>
        <div>
          <dt>Health &amp; education cess</dt>
          <dd>{formatINR(breakdown.tax.cess)}</dd>
        </div>
        <div className="summary__total">
          <dt>Total tax</dt>
          <dd>{formatINR(breakdown.tax.total)}</dd>
        </div>
      </dl>

      {breakdown.tax.marginalRelief ? (
        <p className="note">
          Section 87A marginal relief is active: just above ₹12,00,000, tax is
          capped at the income earned above the threshold.
        </p>
      ) : null}
    </section>
  );
}
