# AGENTS.md

Guidance for AI coding agents working in this repository.

## What this project is

PayClear is a static, client-side web app that converts an Indian annual CTC into
monthly take-home pay, compares the new and old tax regimes for FY 2025-26, and
offers two decision tools: an offer negotiator (target take-home to required CTC)
and a salary-structure optimiser.

**Hard constraint: privacy by construction.** No backend, analytics, telemetry,
third-party scripts, automatic API/network requests, or storage of user salary
data. The Assumptions panel contains official-source links that navigate only
when a user selects them; salary inputs are not sent with those navigations.

## Commands

```bash
npm install        # install dependencies
npm run dev        # Vite dev server on http://localhost:5173
npm test           # Vitest, single run
npm run test:watch # Vitest watch mode
npm run build      # tsc --noEmit && vite build -> dist/
npm run preview    # serve dist/ on http://localhost:4173
```

Node 20+. The build must stay warning-free under strict TypeScript.

## Repository map

```
src/lib/tax.ts          slabs, 87A rebate, surcharge + marginal relief, cess
src/lib/ctc.ts          CTC split and reconciliation, PF, gratuity, HRA, DA, employer NPS, deductions
src/lib/negotiator.ts   CTC for a target monthly take-home; raise retention
src/lib/optimizer.ts    sweep basic % target to maximise cash or cash + retirement
src/lib/format.ts       INR / percent formatting
src/lib/*.test.ts       unit tests for the four domain modules
src/components/         presentational React components, no business logic
src/App.tsx             single source of UI state; passes breakdowns down
src/styles.css          design tokens and all layout
docs/                   tax rules, architecture, Codex evidence index
```

## Domain rules (do not silently change)

1. **Tax tables are data.** Update the constants in `src/lib/tax.ts` when the
   Finance Act changes, then update the pinned expectations in
   `src/lib/tax.test.ts` in the same commit.
2. **Never edit a test to make a failing number pass** unless you can cite the
   statutory rule that justifies the new expectation. State the rule in the commit.
3. **Order of operations** is slab tax → surcharge → rebate → marginal relief →
   cess. Do not reorder.
4. **Surcharge** is capped at 25% in the new regime; 37% applies only in the old
   regime. Marginal relief applies at every tier boundary.
5. **87A marginal relief** applies only in the new regime, just above ₹12L.
6. **HRA exemption** is the minimum of three rules; keep `bindingRule` accurate so
   the UI can explain which rule bound.
7. **Take-home means cash in the bank.** Eligible personal 80C/80D/80CCD(1B)/24(b)
   outflows reduce taxable income under the old regime but are *not* subtracted
   from take-home, because the money remains the user's. Employee PF,
   professional tax and TDS *are* subtracted. Employer NPS under 80CCD(2) is a
   CTC allocation excluded from cash gross, with an eligible deduction in both
   regimes; do not subtract it from take-home a second time.
8. **The optimiser must not sweep voluntary NPS.** A contribution is real money
   leaving the user's account; presenting it as free take-home is misleading.
   It sweeps only the `basicPercent` target between 30% and 60%. The engine may
   cap actual basic to keep basic, HRA, employer PF and gratuity within CTC.
   Its cash + retirement objective counts employee PF, employer PF, gratuity,
   and employer NPS as retirement value; employer NPS is not swept.
9. **Rounding** is to the rupee for displayed monthly figures and two decimals
   inside the engine. Do not introduce floating-point drift into tests.

## Code conventions

- TypeScript strict; prefer explicit return types on exported domain functions.
- No `any`. No non-null assertions in domain code.
- Pure functions in `src/lib`; no React imports there.
- Components receive computed data as props. Derive, do not duplicate, state.
- Use `formatINR` / `formatPercent` for every displayed number.
- Keep accessibility intact: labelled inputs, visible focus, keyboard-operable
  controls, `aria-live` on the headline result if you change its structure.
- Prefer adding a test over adding an explanation.

## Definition of done

A change is complete only when all of the following hold:

- [ ] `npm test` passes.
- [ ] `npm run build` passes with no TypeScript errors.
- [ ] The production preview shows correct numbers for at least ₹6L, ₹12L,
      ₹18L and ₹50L CTC, in both regimes.
- [ ] No new runtime network requests (check the Network panel).
- [ ] No `NaN`, `undefined`, or `Infinity` in the rendered UI at boundary inputs
      (₹0, negative values, very large CTC).
- [ ] No horizontal scroll at 320px, 768px, and 1440px widths.
- [ ] If a Lighthouse score is reported, record the run and tested build; do not
      treat an old score as a current result.
- [ ] Docs updated if an assumption, input, or output changed.

## Things to refuse

- Adding auth, a database, or server-side calculation.
- Adding analytics, session replay, heatmaps, or ad pixels.
- Making financial claims without a code path and a test behind them.
- Presenting estimates as official tax advice.
