import type { SalaryBreakdown } from "../lib/ctc";
import { formatINR } from "../lib/format";

const links = [
  { label: "Income Tax Department", href: "https://www.incometax.gov.in/" },
  { label: "Union Budget", href: "https://www.indiabudget.gov.in/" },
  { label: "EPFO", href: "https://www.epfindia.gov.in/" },
];

export default function Assumptions({ breakdown }: { breakdown: SalaryBreakdown }) {
  const old = breakdown.input.regime === "old";

  return (
    <section className="card" id="assumptions">
      <header className="card__head">
        <div>
          <h2>Assumptions</h2>
          <p>So you can check every number.</p>
        </div>
      </header>

      <ul className="assumptions">
        <li>
          <strong>FY 2025–26 slabs.</strong> New regime: ₹4L / ₹8L / ₹12L / ₹16L /
          ₹20L / ₹24L, then 30%. Old regime keeps the higher senior-citizen
          exemption.
        </li>
        <li>
          <strong>Standard deduction.</strong> {formatINR(breakdown.standardDeduction)}
          {old ? " under the old regime" : " under the new regime"}.
        </li>
        <li>
          <strong>Employer contributions.</strong> 12% EPF and 4.81% gratuity are
          part of CTC but not part of monthly gross. Employee PF is deducted from
          gross, and counts towards the ₹1,50,000 80C ceiling.
        </li>
        <li>
          <strong>Professional tax.</strong> ₹2,400 a year; the exact amount
          depends on your state.
        </li>
        <li>
          <strong>HRA.</strong> Exemption is the smallest of actual HRA, rent
          minus 10% of basic, and 50% (metro) or 40% (non-metro) of basic. It is
          available only in the old regime. Your exemption here: {formatINR(breakdown.hraExemption.exempt)}.
        </li>
        <li>
          <strong>Deduction caps.</strong> 80C ₹1.5L, 80D ₹25k (₹50k from 60),
          80CCD(1B) ₹50k, section 24(b) ₹2L. None of these apply in the new
          regime.
        </li>
        <li>
          <strong>Voluntary outflows.</strong> The headline take-home is before
          the 80C / 80D / NPS / home-loan amounts you enter. Those reduce
          taxable income, but the money itself is still yours to invest or
          spend, so it is not subtracted from the headline number.
        </li>
        <li>
          <strong>Variable pay.</strong> Spread evenly across the year for the
          monthly view. In practice it is usually paid quarterly or annually.
        </li>
        <li>
          <strong>Not covered.</strong> Perquisites, RSUs, ESOPs, leave
          encashment, relocation, gratuity vesting rules and state-specific
          professional tax.
        </li>
      </ul>

      <div className="source-links">
        {links.map((link) => (
          <a key={link.href} href={link.href} target="_blank" rel="noreferrer">
            {link.label}
          </a>
        ))}
      </div>

      <p className="note">
        Educational tool, not tax advice. Verify with a chartered accountant
        before acting on these numbers.
      </p>
    </section>
  );
}
