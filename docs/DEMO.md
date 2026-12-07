# Demo: trust boundaries and three-minute script

Audit base: `2f1b86d3eae5`. The script uses the budget boundary fix (#13, with the catalog range from #17) and the Open Graph legibility fix (#21), both on `main` together with the audit fix (#18). Rehearsed with Node.js 24.22.3.

## Trust boundaries

Nothing in the app accepts free text, sends data to a server or calls an external API. There is no advisor or recommendation service: every answer comes from the bundled catalog.

| Demo element | Data source | Written to | Visible to |
|---|---|---|---|
| Budget builds and buffer/over-budget line (`/budgets`) | `src/data/budgetBuilds.json`, project-authored estimates bundled at build time | nothing | anyone who opens the page |
| Socket/RAM result (`/compatibility`) | `src/data/compatibility.json`, an 8-board sample; checks socket and RAM generation; `src/data/biosSupport.json` adds the minimum BIOS for a few CPU–board pairs from official ASUS CPU support lists | nothing | anyone who opens the page |
| Guide checklist progress | user clicks | browser `localStorage` (`buildmaster.checklist.v1`) | only that browser profile |
| Recovery copies of unreadable progress | the previous `localStorage` value, verbatim | `localStorage` (`buildmaster.checklist.recovery.*`); a JSON file only when the user clicks **Download saved copies** | only that browser profile, or the user's download folder |
| Quiz answers | user clicks | React state only, lost on reload | only that tab |
| Open Graph card (`/opengraph-image`) | static text and the number of guide steps | nothing | anyone the page link is shared with |
| `og:image` URL | `NEXT_PUBLIC_SITE_URL` at **build** time; without it the URL is `http://localhost:3000/...` and the card does not appear when shared | built HTML | public |
| CI artifact `browser-test-results` | e2e run: Next.js start log, pytest XML (runner hostname), one quiz screenshot | GitHub Actions artifacts | anyone who can read this public repository's Actions |

## Synthetic sample and minimum permissions

The budget boundary uses the synthetic builds in `tests/budget.test.ts`: a 1000 zł budget with parts summing to 1000 zł (expected `0 zł buffer`) and 1001 zł (expected `1 zł over budget`). No personal data, account or credential is involved.

Running the demo needs only: read access to a checkout, Node.js 24, `npm ci` (registry access once), and a local port. It needs no environment variables, secrets, deploy rights or GitHub token. `npm run security:check` additionally reads the public npm advisory feed.

## Three-minute script

Prepare before the audience arrives: `npm ci && npm run build` (about 30 s).

| Time | Step | Expected |
|---|---|---|
| 0:00 | Problem: a beginner compares example PC budgets and must not be told a build fits when it does not. `npm start`, open `/budgets`. | `1950 zł`, `550 zł buffer` |
| 0:40 | Entry point: `src/components/BudgetBuilder.tsx` calls `budgetSummary()` from `src/lib/budget.ts`. | equal is inside the budget; any excess is reported as such |
| 1:00 | `npx vitest run tests/budget.test.ts` | `Tests 12 passed`, including the equal and 1 zł over cases (base showed `-1 zł buffer`) and the catalog range note |
| 1:40 | Boundary: the social card. Open `/opengraph-image`, then `npx vitest run tests/opengraphImage.test.ts`. | `Tests 5 passed`: every line is at least 12 px at a 400 px thumbnail |
| 2:20 | Limitation question for the audience: *"Can this app tell you whether a specific CPU works with a specific board?"* Answer: only for a few pairs. It compares socket and RAM generation against an 8-board sample and shows the minimum BIOS for CPU–board pairs taken from official ASUS CPU support lists; every other pair says "No confirmed BIOS data". No clearance or power check, and prices are estimates. | |

Rehearsal: commands and page loads took about 3 s of machine time in total, leaving the rest of the three minutes for narration. No step failed.
