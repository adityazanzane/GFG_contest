# Plan: employer NPS under section 80CCD(2)

**Stage 2 — plan only.** This proposes how to add employer contributions to NPS. No implementation or test changes are authorized by this document. Wait for the product owner’s explicit approval before coding.

## Scope and rule to model

Add an employer contribution to the National Pension System (NPS) as a CTC component and apply the eligible section 80CCD(2) deduction in both tax regimes for the app’s salaried-individual model. Keep voluntary employee NPS under section 80CCD(1B) separate; that remains old-regime-only under the current engine.

For FY 2025–26 / AY 2026–27, the Income Tax Department’s salaried guidance lists a 14% of salary limit for all employer categories in the new regime, and 10% for PSU/other employers versus 14% for Central/State Government employers in the old regime. The Department’s validation rules define the new-regime salary base as basic salary plus dearness allowance. The plan therefore adds an employer category and qualifying dearness allowance, instead of silently assuming those details.

Sources: [Income Tax Department, salaried individuals AY 2026–27](https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1) (80CCD(2) limits for new and old regimes); [CBDT e-Filing ITR 3 validation rules AY 2026–27](https://www.incometax.gov.in/iec/foportal/sites/default/files/2026-06/CBDT_e-filing_ITR-3_Validation%20Rules_V1.0_AY%2026-27.pdf) (new-regime 14% salary base includes basic and DA); [Income Tax Department, new-vs-old FAQ](https://www.incometax.gov.in/iec/foportal/help/new-tax-vs-old-tax-regime-faqs) (80CCD(2) is an exception to the new-regime Chapter VI-A exclusions).

## CTC accounting and equations

Treat the actual employer NPS contribution as money allocated from CTC to retirement, like employer PF and gratuity. Keep it out of cash gross and monthly bank balance. Add a separate component so the CTC still reconciles:

```text
CTC = basic + qualifying DA + HRA + special allowance + variable pay
    + employer PF + gratuity + employer NPS

cash gross = CTC - employer PF - gratuity - employer NPS
            = basic + qualifying DA + HRA + special allowance + variable pay

salary for the 80CCD(2) percentage limit = basic + qualifying DA
eligible employer NPS deduction = min(actual employer NPS, salary × applicable cap)

income before deductions = cash gross + actual employer NPS
                         = CTC - employer PF - gratuity

new-regime taxable income = max(0, income before deductions
                                  - standard deduction
                                  - eligible employer NPS deduction)

old-regime taxable income = max(0, income before deductions
                                  - existing old-regime deductions
                                  - eligible employer NPS deduction)

annual take-home = max(0, cash gross - employee PF - professional tax - tax)
monthly take-home = round-to-rupee(annual take-home / 12)
```

This explicitly adds the employer contribution to salary income and subtracts only the legally eligible deduction. If the actual contribution exceeds the percentage cap, the excess remains taxable. Do not subtract employer NPS a second time from take-home: it is already excluded from `cash gross`. It is different from voluntary employee NPS, which the current app leaves in cash take-home by design.

Applicable 80CCD(2) rate:

| Tax regime | Central/State Government employer | Other employer (including PSU/private) |
|---|---:|---:|
| New | 14% | 14% |
| Old | 14% | 10% |

This is a model for a salaried individual and an annual package. It does not add non-salary income, employer-specific payroll treatments, or pensioner categories.

## New input fields and validation bounds

Add to `SalaryInput`:

| Field | Meaning | Default / bounds |
|---|---|---|
| `employerNps` | Actual annual employer contribution to the employee’s NPS account | `0`; finite and nonnegative; maximum is the remaining CTC after other salary and employer-contribution components. It may exceed the tax deduction cap while fitting within CTC; the excess is taxable. |
| `qualifyingDa` | Annual dearness allowance that forms part of retirement-benefit salary for this cap | `0`; finite and nonnegative; constrained to remaining CTC. Do not treat unrelated allowances as qualifying DA. |
| `employerCategory` | Employer type needed for old-regime cap | Default `"other"`; enum `"government" | "other"`. `government` means Central or State Government for this model. |

The statutory deduction cap is not the input maximum. Compute it from `(basic + qualifyingDa) × rate`; cap the deduction at the actual contribution. Separately bound the actual contribution and DA so all allocated components fit within CTC. Update the variable-pay maximum to account for both new CTC components. Keep the engine defensive for non-finite and negative values, matching existing normalization conventions in `src/lib/ctc.ts`.

`DEFAULT_INPUT` uses zero employer NPS and zero qualifying DA, and `other` employer category, so the existing ₹18L reference case remains unchanged. The UI should make the contribution and qualifying DA annual amounts, while the employer-category control explains why it affects the old regime.

## Proposed source changes

- **`src/lib/ctc.ts`**: add the three `SalaryInput` fields and defaults; add `employerNps` to CTC decomposition and component breakdown; keep component totals equal to CTC; update variable-pay/available-component bounds; compute the regime- and employer-specific 80CCD(2) deduction; include employer NPS in salary income before deductions; include the eligible deduction in `totalDeductions` under both regimes; expose the actual contribution and eligible deduction in `SalaryBreakdown`; leave `computeTax` and FY 2025–26 slab constants unchanged.
- **`src/lib/optimizer.ts`**: include employer NPS in the retirement total for the “cash + retirement” objective. Do not sweep or alter the employer contribution; it is an input, like the existing voluntary NPS setting.
- **Tests**: extend `src/lib/ctc.test.ts` for CTC identity, taxability, and both-regime deduction behavior. Extend `src/lib/optimizer.test.ts` only if the retirement total assertion needs to pin employer NPS inclusion. Keep all existing expectations intact.
- **UI**: add annual employer NPS and qualifying DA inputs plus the employer category selector in `src/components/InputPanel.tsx`; show employer NPS as its own retirement component; update `src/components/Assumptions.tsx` to distinguish employer 80CCD(2), deductible in both regimes within the cap, from voluntary 80CCD(1B), old-regime-only. Keep all calculation logic in `src/lib`.
- **Docs**: update `docs/TAX-RULES.md` and README assumption summaries only after implementation is approved, to explain this CTC treatment and percentage caps.

## Proposed tests with expected numbers

Use this shared fixture unless stated otherwise: CTC ₹12,00,000; basic 50% (₹6,00,000); metro; rent ₹0; age 30; employee PF ₹72,000; employer PF ₹72,000; gratuity ₹28,860; HRA ₹3,00,000; no variable pay or voluntary deductions. The pre-NPS cash gross is ₹10,99,140. In old-regime cases, existing 80C includes employee PF ₹72,000 as the current engine specifies. `simple` in `src/lib/ctc.test.ts` already has these settings.

1. **Default/reference regression:** `employerNps = 0`, `qualifyingDa = 0`, new regime. Eligible 80CCD(2) deduction ₹0; monthly take-home remains the existing ₹85,395 for this ₹12L fixture. Separately preserve the existing default ₹18L case at ₹1,22,045/month.
2. **New regime still allows 80CCD(2):** contribution ₹60,000, other employer, no DA. Eligible deduction ₹60,000 (14% cap is ₹84,000); taxable income ₹9,64,140; total tax ₹0 under the existing 87A rebate; monthly cash take-home ₹80,395. Assert the deduction itself, not just zero tax.
3. **Old regime, other employer at 10% cap:** contribution ₹60,000, no DA. Eligible deduction ₹60,000; taxable income ₹9,14,740; tax ₹99,265.92; monthly take-home ₹72,123.
4. **Old regime, other employer above cap:** contribution ₹84,000, no DA. Eligible deduction remains ₹60,000; ₹24,000 excess is taxable; taxable income ₹9,14,740; tax ₹99,265.92; monthly take-home ₹70,123.
5. **Old regime, government employer at 14% cap:** contribution ₹84,000, no DA. Eligible deduction ₹84,000; taxable income ₹8,90,740; tax ₹94,273.92; monthly take-home ₹70,539.
6. **New regime, contribution exceeds its cap:** contribution ₹1,20,000, other employer, no DA. Eligible deduction ₹84,000; excess ₹36,000 remains taxable; taxable income ₹9,40,140; total tax ₹0 under 87A; monthly take-home ₹75,395.
7. **Qualifying DA counts in the salary cap and CTC:** qualifying DA ₹60,000 and employer NPS ₹66,000, old regime, other employer. Salary base is ₹6,60,000; eligible deduction ₹66,000; taxable income ₹9,08,740; tax ₹98,017.92; monthly take-home ₹71,727. Assert CTC components sum to ₹12,00,000 and cash gross is ₹10,33,140.

Expected figures use the current checked-in FY 2025–26 tax functions, existing ₹2,400 professional-tax assumption, and the rules linked above. These are plan expectations; implementation must add the tests first and retain them unless a statutory correction is documented and approved.

## Risks and decisions to preserve

- **Double counting:** adding employer NPS to taxable salary and subtracting the eligible deduction must happen exactly once. Subtracting it from cash gross and again from take-home would understate cash; omitting the add-back would make contributions above the legal cap untaxed.
- **Regime and employer cap:** new regime is 14% for all employer categories; old regime varies between government and other employers. A single cap constant would be wrong for regime comparison.
- **Salary definition:** the percentage base is basic plus qualifying DA, not total CTC. Keep the DA input limited to the qualifying amount.
- **CTC reconciliation:** DA, employer NPS, variable pay, employer PF, gratuity, HRA and special allowance must never sum above or below CTC after rounding/clamping.
- **Regression surface:** new-regime deduction support changes the current `totalDeductions` branch; protect standard deduction, old-regime 80C/HRA behavior, and the pinned ₹18L reference case.
- **Optimiser meaning:** employer NPS belongs in retirement value but should not be swept as a free tax-saving choice. Preserve the existing rule that the optimiser does not sweep voluntary NPS.
- **Legal scope:** this remains the app’s simplified salaried model. The official cap is based on qualifying salary and employer type; do not generalize this plan to business income or other pensioner-specific rules.

## Approval gate

This document is the complete Stage 2 proposal. **Do not implement until the product owner explicitly approves this plan.**
