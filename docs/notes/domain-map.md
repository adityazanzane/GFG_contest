# PayClear domain map — Stage 1 audit

Read-only audit of the documented app and every file in `src/lib` and `src/components`. Source was not changed. This records implemented behavior, current test evidence, and mismatches; it does not certify the tax treatment against statute.

## 1. Money flow: annual CTC to take-home

For input CTC `C`, basic share `p`, and city factor `h` (`0.50` metro, `0.40` non-metro):

1. Clamp CTC at zero; `basic = round₹(C × clamp(p, 0, 1))`.
2. `HRA = round₹(basic × h)`; employer PF = `round₹(basic × 12%)`; gratuity = `round₹(basic × 4.81%)`.
3. Cap variable pay at the remaining CTC after basic, HRA, employer PF, and gratuity. Special allowance is the nonnegative remainder. `gross = basic + HRA + special allowance + variable pay`.
4. `annual rent = max(0, monthly rent) × 12`. Employee PF = `round₹(basic × 12%)`; professional tax = ₹2,400/year.
5. Compute HRA exemption as the nonnegative minimum of actual HRA, `annual rent − 10% × basic`, and the city limit (50%/40% of basic). In the new regime the engine may still return a displayed HRA exemption, but does not include it in taxable-income deductions.
6. Select standard deduction (₹75,000 new; ₹50,000 old). In old regime, add professional tax, HRA exemption, capped 80C (employee PF plus entered investments, max ₹1,50,000), capped 80D (₹25,000, or ₹50,000 at age 60+), capped NPS 80CCD(1B) (₹50,000), and capped section 24(b) home-loan interest (₹2,00,000). New regime uses only standard deduction.
7. `taxable income = max(0, gross − applicable deductions)`. Compute slab tax, surcharge, rebate, new-regime marginal relief, cess, and total tax.
8. `annual take-home = max(0, gross − employee PF − professional tax − total tax)`; `monthly take-home = round₹(annual take-home / 12)`.

Main implementations: [`ctc.ts`](../../src/lib/ctc.ts:125) (`computeHraExemption`, `decomposeCtc`, `maxVariablePay`, `computeSalary`, `compareRegimes`) and [`tax.ts`](../../src/lib/tax.ts:83) (`ageBand`, `slabsFor`, `slabTax`, surcharge helpers, `computeTax`). The components display passed breakdowns; for example [`MoneyFlow.tsx`](../../src/components/MoneyFlow.tsx:4) renders CTC → gross → take-home.

## 2. Implemented tax and payroll rules → function + test

“Covered” below means a test asserts relevant behavior. The tests do not provide a full tax-table snapshot; gaps are called out explicitly.

| Rule implemented | Function / implementation | Test evidence |
|---|---|---|
| New-regime progressive slabs at ₹4L/8L/12L/16L/20L/24L and old-regime slabs with under-60, senior, and super-senior thresholds | `NEW_SLABS`, `OLD_SLABS`, `ageBand`, `slabsFor`, `slabTax` in `src/lib/tax.ts:32–105` | `src/lib/tax.test.ts:8–17,83–87` checks progressive calculation and old-regime age-band results. It does not assert every new slab edge. |
| Section 87A rebate: new regime up to ₹12L, max ₹60,000; old up to ₹5L, max ₹12,500 | `computeTax` in `src/lib/tax.ts:154–164` | `src/lib/tax.test.ts:19–25,54–60` |
| New-regime Section 87A marginal relief above ₹12L, capped to income above the threshold before cess | `computeTax` in `src/lib/tax.ts:166–177` | `src/lib/tax.test.ts:27–31` checks ₹12,00,001 and expects total ₹1.04 after cess. |
| Surcharge thresholds (₹50L/₹1Cr/₹2Cr/₹5Cr), new-regime cap 25%, old-regime rates through 37%, and surcharge marginal relief | `surchargeRate`, `applicableTier`, `applySurcharge` in `src/lib/tax.ts:72–148` | `src/lib/tax.test.ts:47–51,76–81` checks the new cap at ₹6Cr and relief just above ₹50L. Other tiers and the old 37% cap are not directly asserted. |
| Health and education cess at 4%, applied after rebate and new-regime marginal relief | `CESS_RATE`, `computeTax` in `src/lib/tax.ts:68,179–180` | `src/lib/tax.test.ts:33–45,62–67,76–81` checks several totals including cess. |
| Standard deduction: ₹75,000 new, ₹50,000 old | constants in `src/lib/tax.ts:69–70`; selected in `computeSalary` at `src/lib/ctc.ts:212–213` | New-regime value is asserted in `src/lib/ctc.test.ts:87–90`; no direct old-regime standard-deduction assertion found. |
| HRA exemption: minimum of actual HRA, rent less 10% of basic, and city cap (50% metro / 40% non-metro); deduction applies only in old regime | `computeHraExemption` and regime gating in `computeSalary`, `src/lib/ctc.ts:120–149,205–210,228–237` | `src/lib/ctc.test.ts:50–73` checks rent rule, city limits, and zero rent; `92–95` uses a zero-rent new-regime fixture, so it does not test positive-rent HRA exclusion. |
| 80C includes employee PF and is capped at ₹1.5L; 80D cap ₹25,000 or ₹50,000 at age 60+; 80CCD(1B) capped at ₹50,000; 24(b) capped at ₹2L; these Chapter VI-A deductions are old-regime only | `computeSalary`, `src/lib/ctc.ts:215–237`; caps at `33–38` | Combined old-regime scenario in `src/lib/ctc.test.ts:117–132` checks the regime outcome with the deductions entered, but does not assert each capped amount or age-60 80D transition. New-regime gating is partly checked at `92–95`. |
| Employer PF 12% and gratuity 4.81% of basic are CTC components excluded from gross | `decomposeCtc`, `src/lib/ctc.ts:151–181`; rates at `33–38` | `src/lib/ctc.test.ts:29–47,175–187` |
| Employee PF is 12% of basic, deducted from cash and included within the 80C cap | `computeSalary`, `src/lib/ctc.ts:202–203,215–216` | Identity and CTC tests at `src/lib/ctc.test.ts:97–105,175–187`; no dedicated assertion of the 80C cap interaction. |
| Professional tax fixed at ₹2,400/year; deducted from take-home and included in old-regime deductions | `PROFESSIONAL_TAX`, `computeSalary`, `src/lib/ctc.ts:33,203,228–245` | Take-home identity in `src/lib/ctc.test.ts:97–105`; value is imported from the same constant, so this does not independently pin ₹2,400. |
| Taxable income and take-home floors at zero; voluntary 80C/80D/NPS/home-loan entries lower taxable income but are not deducted from cash take-home | `computeSalary`, `src/lib/ctc.ts:228–245` | New-regime deduction behavior and take-home identity in `src/lib/ctc.test.ts:82–105`; combined old-regime selection in `117–148`. Negative/zero-income floor has no direct test in this suite. |
| Internal tax rounding to 2 decimals; displayed monthly results rounded to whole rupees | `round2` in `src/lib/tax.ts:79–81`; `roundRupee`, monthly outputs in `src/lib/ctc.ts:107–113,292–297` | Tests use tolerances and whole-rupee expectations; no dedicated rounding-boundary test found. |
| Regime comparison selects the higher annual take-home and reports the absolute difference | `compareRegimes`, `src/lib/ctc.ts:303–315` | Old-regime win and new-regime win in `src/lib/ctc.test.ts:117–148`. |

Relevant supporting tests include the pinned reference case ₹18L CTC → about ₹1,22,045/month at `src/lib/ctc.test.ts:108–114`, and variable-pay capping and CTC component identities at `151–196`.

## 3. Three highest-risk input combinations

1. **CTC at the UI minimum (₹3L) with basic at 60% and metro HRA.** Basic ₹1.8L, HRA ₹90,000, employer PF ₹21,600, and gratuity ₹8,658 add to ₹3,00,258 before any special allowance. Since `specialAllowance` floors at zero, the decomposition can exceed entered CTC by ₹258. The UI permits ₹3L and 60% (`src/components/InputPanel.tsx:110–126,128–147`); the engine does not enforce component-sum equality for this combination (`src/lib/ctc.ts:156–180`). Existing exact-sum tests use higher packages (`src/lib/ctc.test.ts:29–47,175–187`).
2. **A large variable-pay share treated as evenly paid monthly.** `decomposeCtc` includes variable pay in gross (`src/lib/ctc.ts:162–169`), and `computeSalary` divides annual take-home by 12 (`292–297`). That can overstate cash received in a typical month when variable pay is paid quarterly or annually. The app explicitly assumes it is spread evenly (`src/components/Assumptions.tsx:57–60`), while the tax-rules doc says it is “not part of the monthly in-hand estimate” (`docs/TAX-RULES.md:73–75`). This is a product-model risk, not a test failure established by this audit.
3. **Income engineered just across a tax cliff or boundary, especially new taxable income just above ₹12L or old-regime taxable income just over a surcharge threshold.** Relief and rebate order materially changes the result; the new ₹12L+₹1 case returns ₹1.04 after cess, and only the new-regime 25% cap at ₹6Cr and old surcharge relief just above ₹50L have direct threshold tests (`src/lib/tax.test.ts:27–31,47–51,76–81`). Inputs that jointly change basic, HRA, age, and deductions can move taxable income across those boundaries, so test cases should be tied to taxable income, not just headline CTC.

## 4. Documentation/code contradictions and gaps

- **Variable-pay timing conflicts:** `docs/TAX-RULES.md:73–75` says variable pay is excluded from monthly in-hand because it is paid later, but `computeSalary` includes it in gross and monthly take-home (`src/lib/ctc.ts:169,242–245,292–297`). The UI instead says it is spread evenly over the year (`src/components/Assumptions.tsx:57–60`). The tax rules doc and implemented/UI model do not currently describe the same result.
- **Test count conflicts:** README reports 38 tests in its architecture and quality-gates sections (`README.md:70,76`) but says 39 in its lifecycle summary (`README.md:109`). `docs/CODEX.md:19` reports 38. This audit did not run the test suite, so it records the textual mismatch without choosing a current count.
- **Tax-rule coverage is broader in prose than in assertions:** `docs/TAX-RULES.md` says every listed rule is pinned by a test (`docs/TAX-RULES.md:3–4`), but no direct tests were found for every surcharge tier / old 37% cap, old standard deduction, individual deduction caps and the age-60 80D transition, or several rounding and input-floor boundaries. Existing tests provide partial/combined coverage; they do not pin each claim independently.
- **Runtime privacy language and source links:** external source links are rendered as ordinary anchors in `src/components/Assumptions.tsx:4–8,68–73`. They are not fetched by the domain engine; opening a source link would navigate to an external site. The project’s “zero external requests at runtime” claim therefore describes normal app calculation/page load, not a user choosing to open a source link (`README.md:28–32`).

## Audit boundary

This note maps the checked-in implementation and its tests. It does not run tests/build/browser checks, validate legal correctness, change tests, or modify source code.
