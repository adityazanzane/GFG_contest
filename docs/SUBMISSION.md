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

## 1. Publish the repository

`gh` is installed but not authenticated. In a terminal:

```powershell
gh auth login          # GitHub.com -> HTTPS -> login with a browser
cd C:\Users\Acer\payclear
gh repo create payclear --public --source . --push --description "Your CTC, decoded - privacy-first India take-home calculator and offer negotiator"
```

Then confirm the repo is public, the default branch is `main`, and the CI job
turns green under the **Actions** tab. CI failing on the first push usually means
`package-lock.json` was not committed; it is.

## 2. Deploy

### Vercel (recommended, zero config)

```powershell
npm i -g vercel
vercel login
vercel --prod
```

Framework preset: Vite. Build `npm run build`. Output `dist`. Copy the production
URL into the submission form.

### Netlify

```powershell
npm i -g netlify-cli
netlify login
netlify deploy --prod --dir=dist
```

Run `npm run build` first. Publish directory is `dist`.

Either host is fine. Do not add analytics during setup.

## 3. Verify the deployed build

Open the live URL in a logged-out browser and check:

- [ ] ₹18,00,000 CTC shows **₹1,22,045/month** in the new regime.
- [ ] Switching to the old regime changes the number and the "best" badge.
- [ ] The negotiator returns a CTC for ₹1,50,000/month.
- [ ] "Apply best structure" changes the basic slider and the take-home figure.
- [ ] `npm run check:dist` passes: no unapproved external origins in built
      assets and no external resource references in the document or styles.
- [ ] Lighthouse CI passes the accessibility, best-practices, and SEO budgets
      of 1.0 (`npx --yes @lhci/cli@0.15.1 autorun`). Reports stay on the local
      filesystem; no Lighthouse dashboard or upload service is configured.
- [ ] Resize to phone width: no horizontal scroll, cards stack.

Screenshot each check into `docs/codex-evidence/screenshots/` with dates.

## 4. Run the Codex sessions

Follow `docs/CODEX.md`, one stage per session, in order. Each session must produce
a commit that exists in the public repo. Fill `docs/codex-evidence/SESSIONS.md`
with the real session links and SHAs as you go.

Do not paste a session link you have not opened in a logged-out browser.

Suggested remaining work that makes the sessions genuine:

| Stage | Real task |
|---|---|
| Understand | `docs/notes/domain-map.md` derived from the code |
| Plan | `docs/notes/plan-80ccd2.md` for employer NPS under 80CCD(2) |
| Build | implement 80CCD(2) with tests |
| Verify | boundary table for ₹0 to ₹5 crore, ages 59/60/79/80 |
| Review | find misleading UI copy; fix the optimiser narrative |
| Document | README / TAX-RULES / AGENTS pass |
| Ship | deploy, tag `v0.1.0`, release notes |
| Automate | CI green, snapshot test for tax tables |

## 5. Build the evidence pack

Public repo or Notion page, readable while logged out:

```
README.md          one-paragraph project summary + live URL
01-understand.md   prompt, findings, session link, screenshot
...
08-automate.md
metrics.md         tests, bundle size, Lighthouse, network calls
```

Link it from the main repo README once it exists (add a line under
"Built with Codex").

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
- **Live project URL:** the production deployment

Open every link in a private window before clicking submit. Then submit once;
duplicate entries look careless.
