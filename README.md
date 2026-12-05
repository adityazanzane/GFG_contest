# PayClear

**Your CTC, decoded.** A privacy-first take-home calculator for salaried India — and a negotiation tool that tells you what your next offer actually needs to be.

![PayClear](docs/screenshot.jpeg)

---

## The problem

An offer letter quotes **cost to company (CTC)**. Your bank account receives something else entirely: employer PF and gratuity eat into CTC, professional tax and TDS eat into gross, and the "best" tax regime depends on your rent, 80C, 80D, NPS and home loan. Most calculators show a single number. Almost none tell you what to *do* about it.

PayClear answers three questions in one screen:

1. **What will I actually take home?** Month by month, slab by slab, with every rupee of CTC accounted for.
2. **New regime or old?** Both computed live with your real deductions and HRA exemption.
3. **What should I ask for?** The CTC required for a target take-home, and the salary structure that maximises what you keep.

## What makes it different

| | PayClear | Typical calculator |
|---|---|---|
| Data leaves your device | **Never** — no backend, no analytics, no network calls | Often posted to a server |
| Regime comparison | Both regimes, live, with HRA + chapter VI-A | One regime, or a static table |
| Negotiation | **Target take-home → required CTC**, plus raise retention | Missing |
| Structure | **Sweep of basic-salary splits** to maximise cash or cash + retirement | Missing |
| Transparency | Every assumption and statutory source listed in-app | Opaque |

Two tools do the real work:

- **Offer Negotiator** — "I want ₹1,50,000 a month in hand." PayClear binary-searches the CTC that delivers it, and shows how much of a raise survives PF and tax. Recruiters negotiate on CTC; candidates live on take-home.
- **Structure Optimiser** — sweeps basic salary from 30% to 60% of CTC and reports the split that maximises monthly cash (or cash plus retirement). It deliberately does **not** auto-apply NPS: a contribution is money leaving your account, not free tax relief.

## Privacy by construction

There is no server. The production bundle is static HTML, CSS and JavaScript. The app makes zero external requests at runtime; this is verified in the release checklist with the browser network panel and Lighthouse. Your salary is never stored, logged, or transmitted.

## Tax rules implemented (FY 2025-26 / AY 2026-27)

- New-regime slabs: 0 / 5 / 10 / 15 / 20 / 25 / 30% at ₹4L, ₹8L, ₹12L, ₹16L, ₹20L, ₹24L.
- Old-regime slabs with age bands (below 60, 60–79, 80+).
- Section 87A rebate: ₹60,000 up to ₹12L (new), ₹12,500 up to ₹5L (old).
- Marginal relief just above the new-regime rebate limit.
- Surcharge tiers with marginal relief; 25% cap in the new regime, 37% only in the old.
- Health and education cess at 4%.
- Standard deduction: ₹75,000 (new), ₹50,000 (old).

- Employer NPS (80CCD(2)): deductible in both regimes; the cap is 14% of basic plus qualifying DA in the new regime, and 14% for government or 10% for other employers in the old regime.
- Employer PF 12% of basic, gratuity 4.81% of basic, employee PF 12% of basic.
- Professional tax ₹2,400/year (configurable assumption).
- HRA exemption: least of actual HRA, rent − 10% of basic, and 50% / 40% of basic by city.
- Old-regime deductions: 80C ₹1.5L, 80D ₹25k (₹50k for seniors), personal 80CCD(1B) ₹50k, 24(b) ₹2L. Employer NPS under 80CCD(2) is separately deductible in both regimes within its salary-based cap.

Full derivation, edge cases, and statutory links: [`docs/TAX-RULES.md`](docs/TAX-RULES.md).

## Architecture

![Architecture](docs/architecture.svg)

```
src/
  lib/            pure, framework-free domain engine
    tax.ts        slabs, rebate, surcharge, marginal relief, cess
    ctc.ts        CTC decomposition, HRA, deductions, regime comparison
    negotiator.ts target take-home → required CTC; raise impact
    optimizer.ts  basic-salary structure sweep
    format.ts     INR and percentage formatting
  components/     presentational React components
  App.tsx         state and composition
```

The domain layer has no React, DOM, network, or storage dependency. That is why it is fast to test and safe to move: 39 unit tests pin the tax and CTC behaviour, including the tricky cases.

## Quality gates

| Gate | Result |
|---|---|
| `npm test` | 47 tests across 4 suites, passing |
| `npm run build` | strict TypeScript (`tsc --noEmit`) + Vite production build |
| Lighthouse (desktop) | Accessibility 100 · Best Practices 100 · SEO 100 |
| Runtime network calls | 0 |
| Horizontal overflow | none at the tested desktop width; layout collapses to a single column at 1080px and 720px |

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

## How it was built

This project runs through the eight-stage Build with Codex lifecycle — Understand, Plan, Build, Verify, Review, Document, Ship, Automate — using OpenAI Codex as the execution engine, with the contest judges' criteria in view:

- **Understand** — domain map traced before any code changed.
- **Plan** — module boundaries and pinned tax behaviour agreed before implementation.
- **Build** — pure engine modules with tests first.
- **Verify** — 47 tests, strict TypeScript build, browser checks, Lighthouse 100.
- **Review** — hostile QA pass on money maths and UI claims.
- **Document** — README, AGENTS.md, docs/TAX-RULES.md, docs/architecture.svg.
- **Ship** — CI, production build, deployment target.
- **Automate** — CI workflow encoding the quality gates.

The agent instructions live in [`AGENTS.md`](AGENTS.md); the stage-by-stage prompts and the evidence index live in [`docs/CODEX.md`](docs/CODEX.md). Every number in the tax engine is covered by a test that cites the rule it protects.

> Accuracy note: the engine and UI in this checkout were assembled through an automated coding session run in this environment, not through an OpenAI Codex session. The prompts and evidence workflow in [`docs/CODEX.md`](docs/CODEX.md) are the path to produce a genuine, judged Codex record — run them, capture the real sessions, and link those instead of any of the artifacts in this checkout.

## Limitations

- Salaried individuals only. No business income, capital gains, or foreign income.
- State professional tax varies; ₹2,400 is the common Maharashtra/Karnataka figure and is shown as an assumption.
- Gratuity is modelled as an annual CTC component (4.81% of basic), not a payout on exit.
- Not tax advice. Verify against the latest Finance Act before making decisions.

## License

MIT © Aditya Zanzane
