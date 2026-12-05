# Stage 4 — hostile boundary verification

Verification used the current FY 2025–26 engine after adding a CTC-safe basic salary clamp. Salary cases use metro, age 30, new regime, ₹0 rent and voluntary deductions unless the row says otherwise. Old-regime age/rent rows use CTC ₹12,00,000 and no other deductions. Expected behavior is checked against the current engine contract and statutory rules documented in `docs/TAX-RULES.md`.

## CTC boundaries

| Input CTC | Expected | Actual | Verdict |
|---:|---|---|---|
| ₹0 | Finite, nonnegative outputs; components sum to CTC | Taxable ₹0; tax ₹0; take-home ₹0; components ₹0 | Pass |
| ₹1 | Components reconcile exactly despite rupee rounding; no negative take-home | Taxable ₹0; tax ₹0; take-home ₹0; components ₹1 | Pass after fix |
| ₹5,99,999 | Finite, nonnegative outputs; components sum to CTC | Taxable ₹4,74,569; tax ₹0; monthly take-home ₹42,597; components ₹5,99,999 | Pass |
| ₹6,00,000 | Finite, nonnegative outputs; components sum to CTC | Taxable ₹4,74,570; tax ₹0; monthly take-home ₹42,598; components ₹6,00,000 | Pass |
| ₹12,00,000 | Finite, nonnegative outputs; components sum to CTC | Taxable ₹10,24,140; tax ₹0; monthly take-home ₹85,395; components ₹12,00,000 | Pass |
| ₹12,00,001 | Finite, nonnegative outputs; no tax cliff; components sum to CTC | Taxable ₹10,24,141; tax ₹0; monthly take-home ₹85,395; components ₹12,00,001 | Pass |
| ₹50,00,000 | Finite, nonnegative outputs; components sum to CTC | Taxable ₹45,04,750; tax ₹9,68,682; monthly take-home ₹2,75,722; components ₹50,00,000 | Pass |
| ₹5,00,00,000 | Finite, nonnegative outputs; components sum to CTC | Taxable ₹4,57,22,500; tax ₹1,72,85,775; monthly take-home ₹21,25,777; components ₹5,00,00,000 | Pass |

## Age, HRA and structure boundaries

| Inputs | Expected | Actual | Verdict |
|---|---|---|---|
| Old regime, age 59, ₹50,000 entered 80D | Under-60 80D cap ₹25,000 and under-60 slabs | 80D ₹25,000; taxable ₹9,49,740; tax ₹1,06,545.92; monthly ₹76,516 | Pass |
| Old regime, age 60, same inputs | Senior 80D cap ₹50,000 and senior slabs | 80D ₹50,000; taxable ₹9,24,740; tax ₹98,745.92; monthly ₹77,166 | Pass |
| Old regime, age 79, same inputs | Same age band and 80D cap as 60 | 80D ₹50,000; taxable ₹9,24,740; tax ₹98,745.92; monthly ₹77,166 | Pass |
| Old regime, age 80, same inputs | Super-senior slabs; 80D remains ₹50,000 | 80D ₹50,000; taxable ₹9,24,740; tax ₹88,345.92; monthly ₹78,033 | Pass |
| Old, rent ₹0, target basic 30% | HRA exemption zero under rent rule; CTC reconciles | Basic ₹3,60,000; HRA ₹1,80,000; exemption ₹0; monthly ₹80,266; components ₹12,00,000 | Pass |
| Old, rent ₹0, target basic 60% | HRA exemption zero; required salary components fit within CTC | Effective basic ₹7,19,381; HRA ₹3,59,691; exemption ₹0; monthly ₹73,813; components ₹12,00,000 | Pass after fix; effective basic is capped below the 60% target |
| Old, rent ₹1,00,00,00,00,000, target basic 30% | HRA exemption bounded by actual HRA and metro city limit | Basic ₹3,60,000; HRA/exemption ₹1,80,000; binding rule `cityLimit`; monthly ₹83,766; components ₹12,00,000 | Pass |
| Old, same very high rent, target basic 60% | HRA exemption bounded by HRA/city limit; components fit CTC | Effective basic ₹7,19,381; HRA/exemption ₹3,59,691; binding rule `cityLimit`; monthly ₹80,047; components ₹12,00,000 | Pass after fix |
| Variable pay equals ₹12L CTC, target basic 30% | Variable pay capped at remaining package; components reconcile | Basic ₹3,60,000; variable ₹5,99,484; special ₹0; component total ₹12,00,000 | Pass |
| Variable pay equals ₹12L CTC, target basic 60% | Variable pay capped at zero after fixed components; components reconcile | Effective basic ₹7,19,381; variable ₹0; special ₹0; component total ₹12,00,000 | Pass after fix |

## Negotiator boundaries

| Target | Expected | Actual | Verdict |
|---:|---|---|---|
| ₹0/month | Immediate finite result; no raise required when current pay already meets target | 0 ms; required CTC ₹18,00,000; increase ₹0; achievable `true` | Pass; returns current CTC per “already met” behavior |
| ₹1,00,00,000/month | Search terminates with finite result and marks target unreachable if ceiling cannot deliver it | 0 ms; required CTC/search ceiling ₹10,00,00,000; increase ₹9,82,00,000; achievable `false` | Pass |

## Finding and disposition

The original engine exceeded CTC when mandatory basic-linked components were rounded or when metro basic was set to 60%: totals were ₹2 for ₹1 CTC, ₹12,01,032 for ₹12L CTC, and ₹5,00,43,000 for ₹5Cr CTC. The engine was wrong: basic, HRA, employer PF and gratuity are all CTC components and cannot exceed the package. The engine now finds the highest whole-rupee basic amount at or below the selected target whose mandatory components fit within CTC. New regression cases pin ₹1, ₹12L and ₹5Cr at metro 60% basic, with variable pay entered as full CTC.

Because the effective basic can be lower than the slider target at the 60% metro boundary, the input hint now labels the percentage as a target and says it may be capped. No tax rule or existing expectation was weakened.

Age outcomes align with the existing old-regime age bands and age-based 80D limits. HRA outcomes align with the statutory minimum-of-three formula. Negotiator outcomes terminate immediately in both cases; the unreachable target is bounded by the existing search ceiling.
