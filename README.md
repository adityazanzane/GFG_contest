# PayClear

**Your CTC, decoded.** A privacy-first take-home calculator for salaried India — and a negotiation tool that tells you what your next offer actually needs to be.

![PayClear](docs/screenshot.jpeg)

---

## The problem

An offer letter quotes **cost to company (CTC)**. Your bank account receives something else entirely: employer PF, gratuity and employer NPS are CTC components outside cash gross; professional tax, employee PF and TDS reduce take-home. The regime comparison depends on which deductions each regime allows for your inputs.

PayClear answers three questions in one screen:

1. **What will I actually take home?** Month by month, slab by slab, with CTC components reconciled to the package.
2. **New regime or old?** Both computed live from the same inputs, with each regime's deduction rules and HRA treatment applied.
3. **What should I ask for?** The CTC required for a target take-home, and the salary structure that maximises what you keep.

## What makes it different

| Area | PayClear behavior |
|---|---|
| Salary data | Calculations run locally; no API or analytics integration |
| Regime comparison | Same inputs; regime-specific HRA and deduction rules |
| Negotiation | Target take-home to required CTC, plus raise retention |
| Structure | Basic target sweep for cash or cash plus retirement |
| Transparency | Key assumptions and official-source links shown in-app |

Two tools do the real work:

- **Offer Negotiator** — "I want ₹1,50,000 a month in hand." PayClear binary-searches for a CTC that reaches the target, and shows how much of a raise remains after PF and tax under the current assumptions.
- **Structure Optimiser**: sweeps a basic-salary target from 30% to 60% and reports the split that maximises monthly cash (or cash plus retirement). The engine may cap actual basic to keep required components within CTC. It does not sweep voluntary NPS; employer NPS remains an entered CTC component and is counted in retirement value.

## Privacy by construction

There is no server-side calculation. The production bundle is static HTML, CSS and JavaScript. Source inspection finds no API, analytics, or browser-storage calls; calculations run in the browser and salary inputs remain in React state. The Assumptions panel has official-source links; selecting one navigates to that external site. Salary inputs are not included in those links or sent by the calculator.

## Tax rules implemented (FY 2025-26 / AY 2026-27)

- New-regime slabs: 0 / 5 / 10 / 15 / 20 / 25 / 30% at ₹4L, ₹8L, ₹12L, ₹16L, ₹20L, ₹24L.
- Old-regime slabs with age bands (below 60, 60–79, 80+).
- Section 87A rebate: ₹60,000 up to ₹12L (new), ₹12,500 up to ₹5L (old).
- Marginal relief just above the new-regime rebate limit.
- Surcharge tiers with marginal relief; 25% cap in the new regime, 37% only in the old.
- Health and education cess at 4%.
- Standard deduction: ₹75,000 (new), ₹50,000 (old).

- Employer NPS (80CCD(2)): included in CTC and excluded from cash gross; deductible in both regimes up to the applicable cap. The cap is 14% of basic plus qualifying DA in the new regime, and 14% for government or 10% for other employers in the old regime. Any contribution above the cap remains taxable.
- Employer PF 12% of basic, gratuity 4.81% of basic, employee PF 12% of basic.
- Professional tax ₹2,400/year (fixed engine assumption).
- HRA exemption: least of actual HRA, rent − 10% of basic, and 50% / 40% of basic by city.
- Old-regime deductions: 80C ₹1.5L, 80D ₹25k (₹50k for seniors), personal 80CCD(1B) ₹50k, 24(b) ₹2L. Employer NPS under 80CCD(2) is separately deductible in both regimes within its salary-based cap.

Full derivation, edge cases, and statutory links: [`docs/TAX-RULES.md`](docs/TAX-RULES.md).

## Architecture

![Architecture](docs/architecture.svg)

```
src/
  lib/            pure, framework-free domain engine
    tax.ts        slabs, rebate, surcharge, marginal relief, cess
    ctc.ts        CTC decomposition/reconciliation, HRA, deductions, regime comparison
    negotiator.ts target take-home → required CTC; raise impact
    optimizer.ts  basic-salary structure sweep
    format.ts     INR and percentage formatting
  components/     presentational React components
  App.tsx         state and composition
```

The domain layer has no React, DOM, network, or storage dependency. The current suite has 50 unit tests across four files, covering tax, CTC, negotiation and optimisation behavior.

## Quality gates

| Gate | Result |
|---|---|
| `npm test` | 50 tests across 4 suites, passing |
| `npm run build` | strict TypeScript (`tsc --noEmit`) + Vite production build |
| Runtime behavior | No API, analytics, or storage calls found in source; official-source links navigate only when selected |

## Run it locally

```bash
npm install
npm run dev      # http://localhost:5173
npm test
npm run build    # outputs dist/
npm run preview  # serve the production build
```

Requires Node 20+.

## Deploy

`dist/` is fully static. Any static host works:

- **Vercel**: import the repo, framework preset "Vite", build `npm run build`, output `dist`.
- **Netlify**: build `npm run build`, publish `dist`.
- **GitHub Pages**: `npm run build`, publish `dist` (set `base` in `vite.config.ts` to the repo path).

## Build and evidence lifecycle

The repository documents the eight-stage workflow in [`docs/CODEX.md`](docs/CODEX.md). Current artifacts include the domain map, approved employer-NPS plan, implementation and tests, boundary matrix, and product-lie copy fixes. The session index at `docs/codex-evidence/SESSIONS.md` has no session links or commit SHAs recorded yet, so these docs do not claim a complete public contest evidence pack. The CI workflow exists at `.github/workflows/ci.yml`; no live deployment URL is recorded here.

The agent instructions are in [`AGENTS.md`](AGENTS.md); tax assumptions and sources are in [`docs/TAX-RULES.md`](docs/TAX-RULES.md).
## Limitations

- Salaried individuals only. No business income, capital gains, or foreign income.
- State professional tax varies; ₹2,400 is the common Maharashtra/Karnataka figure and is shown as an assumption.
- Gratuity is modelled as an annual CTC component (4.81% of basic), not a payout on exit.
- Not tax advice. Verify against the latest Finance Act before making decisions.

## License

MIT © Aditya Zanzane
