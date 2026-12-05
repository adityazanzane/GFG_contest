# Tax rules and assumptions

PayClear targets **FY 2025-26 (AY 2026-27)** for a resident salaried individual.
Every rule below is implemented in `src/lib/tax.ts` or `src/lib/ctc.ts` and pinned
by a test. This file explains the *why*; the tests prove the *what*.

## 1. New regime (default)

| Taxable income | Rate |
|---|---|
| Up to ₹4,00,000 | Nil |
| ₹4,00,001 – ₹8,00,000 | 5% |
| ₹8,00,001 – ₹12,00,000 | 10% |
| ₹12,00,001 – ₹16,00,000 | 15% |
| ₹16,00,001 – ₹20,00,000 | 20% |
| ₹20,00,001 – ₹24,00,000 | 25% |
| Above ₹24,00,000 | 30% |

- Standard deduction: **₹75,000**.
- Section 87A rebate: up to **₹60,000** when taxable income ≤ **₹12,00,000**.
- Marginal relief applies just above ₹12,00,000 so that tax cannot exceed the
  income above the threshold.
- Surcharge is capped at **25%** in this regime.
- Chapter VI-A deductions (80C, 80D, 80CCD(1B), 24(b)) are **not** available. Employer contribution under 80CCD(2) remains deductible, up to 14% of salary (basic plus qualifying DA).

Worked check: ₹18,00,000 CTC → ₹16,78,968 gross → ₹10,24,140 taxable after
employer PF/gratuity, employee PF, professional tax and the ₹75,000 standard
deduction → **₹1,25,625.34 tax** → **₹1,22,045/month** take-home. This case is
asserted in `ctc.test.ts`.

## 2. Old regime

Basic exemption by age:

| Age | Exemption |
|---|---|
| Below 60 | ₹2,50,000 |
| 60–79 | ₹3,00,000 |
| 80+ | ₹5,00,000 |

Slabs above the exemption: 5% to ₹5L, 20% to ₹10L, 30% above ₹10L.

- Standard deduction: **₹50,000**.
- Section 87A rebate: up to **₹12,500** when taxable income ≤ **₹5,00,000**.
- Surcharge tiers: 10% over ₹50L, 15% over ₹1Cr, 25% over ₹2Cr, 37% over ₹5Cr,
  each with marginal relief.

## 3. Deductions (old regime only)

| Section | Cap | Notes |
|---|---|---|
| 80C | ₹1,50,000 | Employee PF is counted inside this cap |
| 80D | ₹25,000 (₹50,000 if 60+) | Health insurance premium |
| 80CCD(1B) | ₹50,000 | Additional NPS, over and above 80C |
| 24(b) | ₹2,00,000 | Home-loan interest on a self-occupied property |

These reduce taxable income. They are **not** subtracted from the headline
take-home, because the money is still the user's — it moved from bank balance to
an investment. The UI states this explicitly.

Employer NPS under section 80CCD(2) is also deductible in the old regime: the cap is 14% of basic plus qualifying DA for Central/State Government employers, and 10% for other employers. Any contribution above the applicable cap remains taxable.

## 4. CTC decomposition

```
CTC
├── Basic salary                    basicPercent × CTC (30%–60%)
├── Qualifying DA                   user input; included in cash gross
├── HRA                             50% of basic (metro) / 40% (non-metro)
├── Special allowance               balancing figure
├── Employer PF                     12% of basic
├── Gratuity                        4.81% of basic
├── Employer NPS                    user input under 80CCD(2)
└── Variable pay                    user input
```

`grossSalary = CTC − employer PF − gratuity − employer NPS`. This is cash gross and includes qualifying DA and variable pay. Employer NPS is added back to salary income before deductions, then the eligible 80CCD(2) amount is deducted in both regimes. The eligible amount is the lesser of the actual contribution and `(basic + qualifying DA) × applicable cap`. Variable pay is capped at the CTC remainder after basic, HRA, employer PF, gratuity, qualifying DA and employer NPS; the remainder becomes special allowance.

Employee deductions from gross:

- Employee PF: 12% of basic.
- Professional tax: ₹2,400/year (₹200/month).
- TDS: annual tax ÷ 12.

`annualTakeHome = grossSalary − employee PF − professional tax − tax`.

## 5. HRA exemption

For the old regime only, exemption is the **minimum** of:

1. Actual HRA received.
2. Rent paid − 10% of basic salary.
3. 50% of basic (metro: Delhi, Mumbai, Kolkata, Chennai) or 40% (elsewhere).

The binding rule is surfaced so users can see which constraint limits them. Rent
for a month is annualised. If rent is zero, the exemption is zero.

## 6. Surcharge and marginal relief

Surcharge is applied to the slab tax before rebate and cess. At each threshold,
marginal relief caps `tax + surcharge` at:

```
tax_at_threshold × (1 + previous_rate) + (income − threshold)
```

so crossing a surcharge tier can never reduce post-tax income. The new regime
caps the rate at 25%, which matters above ₹2 crore.

## 7. Rounding

- Engine internals: two decimals.
- Displayed monthly figures: nearest rupee.
- Displayed percentages: one decimal.

## 8. Known simplifications

- Resident, salaried, no business or capital-gains income.
- Professional tax fixed at ₹2,400; actual amounts vary by state.
- Gratuity modelled as an annual accrual, not an exit payment.
- Employer NPS under 80CCD(2) uses the entered contribution, qualifying DA, and employer category to determine the deduction cap.
- No cess on surcharge edge cases beyond the standard order of operations.
- HRA assumes rent is paid for all twelve months.

## 9. Sources

- Income-tax Department, individual slabs and rebate:
  <https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1>
- Finance Act 2025 changes (slabs, rebate, standard deduction):
  <https://www.indiabudget.gov.in/>
- Section 87A and marginal relief:
  <https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1>
- EPF contribution rates: <https://www.epfindia.gov.in/>
- Section 80CCD(2) limits: <https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1>
- Payment of Gratuity Act, 1972 (4.81% accrual): <https://labour.gov.in/>

Tax law changes. Re-verify before each financial year and update the constants
and tests together.
