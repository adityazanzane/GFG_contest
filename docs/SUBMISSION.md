# Submission runbook

Everything between "working app" and "submitted entry". Work top to bottom.

## 0. What the submission needs

From the Build with Codex Challenge rules:

- [ ] Public GitHub repository with real commit history and `AGENTS.md`
- [ ] Public Codex Evidence Pack link (all eight lifecycle stages)
- [ ] Live or runnable project URL
- [ ] Form: Name, Codex account email, workshop attendance date, project title,
      repo link, evidence pack link, live URL

Judging weights: lifecycle coverage and depth 30, Codex capability use and fit
25, model and reasoning-effort discipline 20, working result and craft 15,
problem and originality 10.

Form: <https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform>

## Current verified release

- Public repository: <https://github.com/adityazanzane/GFG_contest>
- Production site: <https://adityazanzane.github.io/GFG_contest/>
- Deployment commit: `6e347dfbd5ccaaab4bfa888ac8fb5d930d8ffc4a`
- GitHub Pages deployment run #2: `47514197724` (success).
- CI run #4: `47514197655` (success).
- Lighthouse sandbox-fix CI run #2: `47512679612` (success).
- Evidence pack: <https://github.com/adityazanzane/GFG_contest/tree/main/docs/codex-evidence>

## 1. Repository status

The repository is public on `main` at
`6e347dfbd5ccaaab4bfa888ac8fb5d930d8ffc4a`. The final CI run is green (run ID
`47514197655`).

## 2. Deployment

GitHub Pages deploys `dist/` through `.github/workflows/deploy.yml` on pushes to
`main` and manual workflow dispatch. The repository Pages source is GitHub
Actions. The production URL is
<https://adityazanzane.github.io/GFG_contest/>. Deployment run #2
(`47514197724`) completed successfully.

## 3. Verify the deployed build

The following checks were recorded for the final release:

- [x] The live page loads at <https://adityazanzane.github.io/GFG_contest/>.
- [x] The ₹18,00,000 CTC reference case shows ₹1,22,045/month in the new regime.
- [x] `npm run check:dist` passes in final CI run #4 (`47514197655`).
- [x] Lighthouse CI passes accessibility, best-practices, and SEO budgets in
      final CI run #4 (`47514197655`).

- [x] ₹18,00,000 CTC shows **₹1,22,045/month** in the new regime.
- [ ] Switching to the old regime changes the number and the "best" badge.
- [ ] The negotiator returns a CTC for ₹1,50,000/month.
- [ ] "Apply best structure" changes the basic slider and the take-home figure.
- [ ] Resize to phone width: no horizontal scroll, cards stack.

Regime switching, optimiser interaction, and phone layout remain unverified
manual checks.

## 4. Session evidence

The stage artifacts and verified SHAs are indexed in
`docs/codex-evidence/SESSIONS.md`. Public session share links are not yet
available. Add only real links that can be opened publicly; do not guess.

## 5. Evidence pack

The public evidence folder is
<https://github.com/adityazanzane/GFG_contest/tree/main/docs/codex-evidence>.
It contains the stage index and deployment record. The underlying stage
artifacts remain under `docs/notes/`. Public session share links are not present.

## 6. Demo script (2 minutes)

If a video or live demo is requested:

1. **0:00** — Open with the offer-letter problem. Enter ₹18,00,000 CTC.
   "The offer says eighteen lakh. The bank gets one lakh twenty-two thousand."
2. **0:25** — Drag basic salary to 60%. Point at the composition bar and the
   money-flow strip. "Every rupee is accounted for."
3. **0:50** — Switch to the old regime, open deductions, add ₹1.5L 80C and
   ₹25,000 rent. "It recomputes both regimes and tells you which wins."
4. **1:20** — Negotiator: target ₹1,50,000/month. "This is the CTC to ask for."
   Then raise impact: "A ₹5L raise is worth ₹22,000 a month, not ₹41,000."
5. **1:45** — DevTools Network: zero requests. "No backend, no analytics. This
   is why the salary never leaves the tab."
6. **1:55** — Close on the test suite and the live URL.

## 7. Submit

Fill the form with:

- **Name:** Aditya Zanzane
- **Codex account email:** the email tied to the Codex account used for the sessions
- **Workshop attendance date:** the date on the workshop ticket/confirmation
- **Project title:** PayClear — Your CTC, Decoded
- **GitHub repository:** the public repo URL
- **Codex Evidence Pack:** the public evidence URL
- **Live project URL:** <https://adityazanzane.github.io/GFG_contest/>

Open every link in a private window before clicking submit. Then submit once;
duplicate entries look careless.
