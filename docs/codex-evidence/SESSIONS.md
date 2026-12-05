# Codex session index

Working index for the eight lifecycle stages. Fill this in **as you finish each
real Codex session**. Replace `—` with a session link and a commit SHA. Never
paste a link to a private or deleted session: judges must be able to open it.

A session link is better than a transcript. If the session tool does not provide
shareable links, export the transcript to PDF/HTML, put it in this folder, and
link the file.

| # | Stage | Session link | Commit | Artifact |
|---|---|---|---|---|
| 1 | Understand | — | — | `docs/notes/domain-map.md` |
| 2 | Plan | — | — | `docs/notes/plan-80ccd2.md` |
| 3 | Build | — | — | `src/lib/ctc.ts`, tests |
| 4 | Verify | — | — | verification table, regression tests |
| 5 | Review | — | — | review fixes |
| 6 | Document | — | — | `README.md`, `AGENTS.md`, `docs/` |
| 7 | Ship | — | — | CI run, live URL |
| 8 | Automate | — | — | `.github/workflows/ci.yml` |

## Per-session note template

```markdown
### Stage N — <name> (<date>)

- Prompt used:
- What Codex proposed:
- What I changed or rejected, and why:
- Command output (tests / build / Lighthouse):
- Commit:
- Session link:
- Screenshot: screenshots/NN-<name>.png
```

## Before submitting

- [ ] All eight rows have a working session link.
- [ ] Every commit SHA in the table exists in the public repository history.
- [ ] Screenshots are real, readable, and dated.
- [ ] The live URL loads without login.
- [ ] `npm test` and `npm run build` pass on a clean clone.
- [ ] The evidence pack's public link is reachable from a logged-out browser.
