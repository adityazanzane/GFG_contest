# Built with Codex

This document explains how PayClear is developed with OpenAI Codex, which
artifact each lifecycle stage produced, and the prompts that keep the work
honest. It doubles as the index for the public Codex Evidence Pack.

> **Evidence rule.** Every claim here points at a file in this repository, a
> passing command, or a real session link. Nothing is reconstructed after the
> fact. If a stage happened differently, record what actually happened — a
> truthful shorter log beats a polished fake one.

## The eight stages

| Stage | Question Codex answers | Artifact in this repo |
|---|---|---|
| **Understand** | What is the problem, who has it, what already exists? | `docs/TAX-RULES.md`, discovery notes in the evidence pack |
| **Plan** | What is the smallest correct slice, and how will we know it works? | Module boundaries in `src/lib/`, test list in `src/lib/*.test.ts` |
| **Build** | Implement against the plan, in small verifiable steps. | `src/lib/*.ts`, `src/components/*` |
| **Verify** | Does it pass tests, build, and real inputs? | `npm test` (47 tests), `npm run build`, Lighthouse 100/100/100 |
| **Review** | What is wrong, fragile, or misleading? | Fixes in `optimizer.ts` (NPS removed from the sweep), UI copy that separates tax from cash flow |
| **Document** | Can a stranger run, trust, and extend it? | `README.md`, `AGENTS.md`, `docs/TAX-RULES.md`, `docs/architecture.svg` |
| **Ship** | Is it deployed and reproducible? | `dist/` on a static host, CI workflow, release checklist |
| **Automate** | What should stop needing a human? | `.github/workflows/ci.yml` (test + build on every push) |

## Stage playbook

The prompts below are meant to be pasted into Codex one at a time, in order, in
the repository root. Each one has an explicit **done** condition so the session
produces evidence instead of chat.

### 1. Understand

**Goal:** force a written model of the domain before touching code.

```text
Read README.md, AGENTS.md, docs/TAX-RULES.md and every file in src/lib.

Then write docs/notes/domain-map.md containing:
1. The money flow from CTC to bank balance, as a formula chain.
2. Every tax rule implemented, with the function and test that covers it.
3. Three inputs that are most likely to produce a wrong answer, and why.
4. Anything in the code that contradicts the documentation.

Do not change source code. Cite file paths and line numbers.
```

**Capture:** the generated `docs/notes/domain-map.md`, plus a screenshot of the
session and the commit SHA that adds it.

**Done when:** a reviewer can trace every displayed number back to a function.

### 2. Plan

**Goal:** turn a vague idea into a testable slice.

```text
Propose the next feature as a plan, not code: support for employer NPS under
section 80CCD(2), which is deductible in BOTH regimes.

Write docs/notes/plan-80ccd2.md with:
- the exact CTC accounting change (does employer NPS come out of CTC? show the formula),
- the input(s) to add and their validation bounds,
- the tax change in tax.ts vs ctc.ts,
- at least six test cases with expected numbers, including the new-regime case
  where the deduction still applies,
- the UI change, in one sentence,
- what could break in existing tests.

Wait for approval before implementing.
```

**Capture:** the plan file and the approval turn in the session.

**Done when:** the plan names files, formulas, and expected numbers.

### 3. Build

**Goal:** implement only what the plan approved.

```text
Implement docs/notes/plan-80ccd2.md exactly.

Constraints:
- Keep src/lib pure: no React, no DOM, no I/O.
- Add the input to SalaryInput with a safe default of 0.
- Do not change unrelated behaviour.
- Add the tests from the plan first, watch them fail, then make them pass.
- Run npm test and npm run build before reporting back.

Report: files changed, test output, and any deviation from the plan with a reason.
```

**Capture:** the failing-then-passing test output, the diff, and `npm test`.

**Done when:** `npm test` and `npm run build` both pass with the new cases.

### 4. Verify

**Goal:** attack the implementation instead of admiring it.

```text
Act as a hostile QA engineer. Do not modify src/lib yet.

Verify the engine against these inputs and report a table of expected vs actual:
- CTC 0, 1, 5,99,999, 6,00,000, 12,00,000, 12,00,001, 50,00,000, 5,00,00,000
- Age 59, 60, 79, 80 in the old regime
- Rent 0 / very high rent, basic 30% / 60%
- Basic percent at both slider ends, variable pay equal to CTC
- Target take-home of 0 and of 1 crore per month in the negotiator

For each mismatch, say whether the engine or your expectation is wrong, citing
the rule. Then add regression tests for anything that is genuinely wrong.
```

**Capture:** the verification table and the resulting regression tests.

**Done when:** boundary inputs produce no `NaN`, `Infinity`, negative tax, or
negative take-home, and the negotiator terminates for every target.

### 5. Review

**Goal:** find the product lie, not just the bug.

```text
Review PayClear as a sceptical personal-finance editor.

Find places where the UI implies something the maths does not support, for
example: treating an investment as a loss of take-home, comparing regimes with
different deduction assumptions, showing precision the rules do not justify, or
using "saving" where the user is actually deferring consumption.

For each finding: quote the UI text, quote the code, explain the harm, propose
the smallest honest fix. Do not rewrite the whole app.
```

**Capture:** the review findings, the commit that fixes the NPS/take-home
confusion, and a before/after screenshot.

**Done when:** every number on screen has a label that is literally true.

### 6. Document

**Goal:** make the repository legible without the author present.

```text
Update the documentation for the current code.

Deliver:
1. AGENTS.md: commands, repo map, domain invariants, definition of done.
2. docs/TAX-RULES.md: every rule, its source, and a worked example.
3. README.md: problem, differentiators, screenshot, quality gates, deploy, limits.
4. docs/architecture.svg: one diagram showing the pure engine inside the browser.

Check that every path and command you mention actually exists. Run the commands.
```

**Capture:** the docs commit and a link check pass.

**Done when:** a new contributor can run the app from a clean clone using only
the README.

### 7. Ship

**Goal:** a public, reproducible release.

```text
Prepare the release.

1. Run npm ci, npm test, npm run build from a clean checkout.
2. Confirm dist/ contains no external requests: inspect index.html and the bundle
   for http(s) URLs that are not source links shown as text.
3. Add .github/workflows/ci.yml running test + build on push and pull request.
4. Deploy dist/ to a static host and record the URL.
5. Tag v0.1.0 with release notes listing the tax rules covered.
```

**Capture:** CI run URL, deployed URL, tag, release notes.

**Done when:** a stranger can open the URL, change CTC, and see a correct number.

### 8. Automate

**Goal:** remove recurring manual checks.

```text
Automate the checks a reviewer would otherwise repeat:

- CI: typecheck, tests, build on every push (required).
- A tax-table snapshot test that fails when a slab constant changes without a
  corresponding test update.
- A Lighthouse CI budget: accessibility >= 1.0, best-practices >= 1.0.
- A release checklist script that asserts dist/ has no external origins.

Keep it proportionate: no dashboards, no bots, no services to maintain.
```

**Capture:** the workflow file, a green run, and the checklist command output.

**Done when:** the quality gates run without a human remembering them.

## Codex capability map

| Capability | Where it is used | Why it fits |
|---|---|---|
| Repository reading / `AGENTS.md` | Every session starts by loading repo rules | Keeps the privacy and purity constraints in force without repeating them |
| Plan mode | Understand and Plan stages | Forces a written model and an approval gate before code |
| Terminal execution | Build, Verify, Ship | Tests and builds are the evidence; Codex runs them, not the human |
| Test-first edits | Build stage | A failing test is the acceptance criterion |
| Browser / screenshot review | Verify and Review | Confirms the rendered number, not just the unit test |
| Code review | Review stage | Finds misleading copy and edge cases the author is blind to |
| Multi-file refactor | Build (80CCD(2)) | Touches engine, types, UI, tests and docs in one coherent change |
| CI authoring | Automate | Encodes the quality gates so they survive the author |

## Model and reasoning-effort discipline

Reasoning effort is a budget. Spend it where a wrong answer is expensive.

| Stage | Effort | Model choice | Rationale |
|---|---|---|---|
| Understand | High | Strongest reasoning model | Reading five modules and reconciling docs with code is where misreads compound |
| Plan | High | Strongest reasoning model | The plan fixes formulas and edge cases before code exists |
| Build (tax logic) | High | Strong reasoning model | Money maths, order of operations, rounding |
| Build (UI copy/CSS) | Medium | Fast model | Cheap to inspect and revise visually |
| Verify | High | Strong reasoning model, fresh session | Independence matters; the author's session has confirmation bias |
| Review | High | Strong reasoning model with a hostile persona | Product lies are harder to see than syntax errors |
| Document | Low–medium | Fast model | Mechanical once the facts exist; verify links and commands |
| Ship / Automate | Medium | Fast model | YAML and commands, verified by running them |

Record the effort level and model in each session note. A judge can then see that
high effort was reserved for irreversible reasoning, not sprayed everywhere.

## Evidence pack layout

Create a public folder or repository named `payclear-codex-evidence` with:

```
README.md                 what the project is, one paragraph
01-understand.md          prompt, what Codex found, session link, screenshot
02-plan.md                plan file, approval turn, session link
03-build.md               diffs, failing test -> passing test, session link
04-verify.md              expected-vs-actual table, regression tests
05-review.md              findings, fixes, before/after
06-document.md            docs commits, link check
07-ship.md                CI run, live URL, tag
08-automate.md            workflow, green run
metrics.md                test count, build size, Lighthouse scores, network calls
screenshots/              real screenshots, dated
```

Use `docs/codex-evidence/SESSIONS.md` in this repository as the working index.
Paste real session links and commit SHAs as you finish each stage. Do not invent
links: a judge who clicks a dead or private link discards the whole pack.

## Metrics to publish

| Metric | How to measure |
|---|---|
| Tests | `npm test` — currently 39 across 4 suites |
| Bundle | `npm run build` — JS ~77 kB gzipped, CSS ~4 kB gzipped |
| Lighthouse | desktop run against `npm run preview` |
| Network calls at runtime | DevTools Network panel, hard reload, zero third-party origins |
| Test coverage (if added) | `npx vitest run --coverage` |
| Time to first correct answer | stopwatch: open URL → change CTC → read take-home |

## Prompt hygiene

- One stage per session. Long mixed sessions produce vague evidence.
- State the **done condition** in the prompt. Without it, Codex stops at "looks good".
- Ask for file paths and commands in the reply; those are verifiable.
- Paste failing output verbatim instead of describing it.
- Keep human decisions visible: "I chose X because Y" is stronger evidence of
  judgement than a perfect diff.
