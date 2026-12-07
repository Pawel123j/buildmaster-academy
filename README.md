# BuildMaster Academy

BuildMaster Academy is a small educational app for learning the order of a PC build. It combines a guided checklist, a limited motherboard filter, example budget allocations, and a short quiz. It uses local JSON data and browser storage; it does not connect to retailer, manufacturer, or compatibility APIs.

## Run it locally

Use Node.js 24, matching CI, and install the locked dependencies:

```bash
npm ci
npm run dev
```

Open the local address printed by Next.js. The home page is a short introduction; each tool has its own route.

Fastest first evidence from a clean checkout (offline after `npm ci`, about 15 s):

```bash
npm ci
npm test
```

Expected: every Vitest case passes (`Tests  N passed`, no failures) and the command exits 0. Required versions come from `package.json` (`engines`: Node.js `>=24 <25`) and CI (Node.js 24, Python 3.12). The checks below differ in what they need:

| Step | Needs |
|---|---|
| `npm ci`, `lint`, `typecheck`, `test`, `build` | Node.js 24 and the npm registry for the first install only |
| `npm run security:check` | live npm advisory feed; fails closed, so a newly published advisory turns it red without any code change |
| `python -m pytest -q e2e` | Python 3.12+, a downloaded Chromium, and a non-root user (or unprivileged user namespaces, as CI enables), because the suite keeps Chromium's sandbox on |

For a deployed build, set `NEXT_PUBLIC_SITE_URL` (for example `https://your-domain`) **before** `npm run build`. It is baked into the `og:image` link; without it the link points to `http://localhost:3000` and the share card does not appear. Data boundaries and a three-minute demo script are in [docs/DEMO.md](docs/DEMO.md).

| Route | Demo |
|---|---|
| `/` | Start page and links to the learning tools |
| `/guide` | PC build steps and saved checklist |
| `/compatibility` | Filter the sample board data by CPU socket and RAM type, and show the minimum BIOS for CPU–board pairs confirmed by the manufacturer |
| `/budgets` | Example part allocations in PLN |
| `/quiz` | Multiple-choice PC building quiz |
| `/project` | Project notes and limitations |

![Current mobile start page](docs/screenshots/07-mobile-landing.png)
![Current mobile compatibility checker](docs/screenshots/08-mobile-compatibility.png)

These images are captured from the production app by the Playwright suite at a 390 px viewport.

## Data limits

Budget amounts are educational estimates, not current retailer quotes. A build whose parts sum exactly to its budget shows a 0 zł buffer; any excess, even 1 PLN, is shown as “over budget” instead of a negative buffer. The page states the budget range the examples cover (currently 2500–7000 zł); budgets outside it are not modelled, and an empty dataset shows a message instead of an empty page. Some components are generic categories rather than tested product models. The compatibility tool checks socket and memory generation. For a few CPU–board pairs it also shows the minimum BIOS copied from the board maker's official CPU support list (`src/data/biosSupport.json`, checked 2026-12-07) and separates three results: works out of the box, BIOS update required, and no confirmed data. Sources:

- [ASUS CPU support list: TUF GAMING B650M-PLUS](https://www.asus.com/motherboards-components/motherboards/tuf-gaming/tuf-gaming-b650m-plus/helpdesk_cpu?model2Name=TUF-GAMING-B650M-PLUS): Ryzen 5 7600X since 0602 (the earliest version in the list, so no update), Ryzen 7 7800X3D since 1409, Ryzen 7 9800X3D since 2613, Ryzen 7 9850X3D since 3263.
- [ASUS CPU support list: PRIME Z790-A WIFI](https://www.asus.com/motherboards-components/motherboards/prime/prime-z790-a-wifi/helpdesk_qvl_cpu?model2Name=PRIME-Z790-A-WIFI) and [its BIOS history](https://www.asus.com/us/supportonly/prime%20z790-a%20wifi/helpdesk_bios/) (first release 0411): Core i5-14600K since 1205.

Every other pair, including all MSI, Gigabyte and ASRock boards in the sample, shows "No confirmed BIOS data": their CPU lists are loaded by script and could not be read reliably, so nothing is guessed. The tool still does not verify memory capacity, case clearance, cooling, power requirements, or storage lanes. Confirm exact parts with their manufacturers before buying.

Checklist progress is versioned in `localStorage`. Old or unknown step IDs are removed from the visible progress, duplicate entries do not inflate completion, and failed writes keep progress in the current tab with a retry message. Unreadable or unsupported saved formats are copied verbatim to separate recovery keys before replacement. If reading, saving or verifying a copy fails, the original remains untouched and new progress stays in the tab for retry. **Download saved copies** exports those originals, including after reload. These copies share the same browser storage: clearing browser data removes both progress and recovery copies.

## Quality checks

```bash
npm run lint
npm run typecheck
npm test
npm run security:check
npm run build
```

The 54 Vitest cases cover compatibility rules (including same-socket/different-socket catalog cases), the budget boundary (equal vs. 1 PLN over), quiz scoring when an answer is activated twice, the project page's README and data-source claims, Open Graph card legibility at 400 px and catalog consistency and recovery before replacing damaged progress. Five sandboxed Chromium scenarios check checklist persistence (after reload and after leaving the guide and returning with Back/Forward), keyboard access to the guide through the mobile menu (state announced, Escape closes), quota recovery, corrupt-data backup and actual file download, compatibility results, the quiz, mobile overflow and independence from Google Fonts. See [recovery evidence](docs/RECOVERY_VALIDATION.md) and the [temporary parser patch review](SECURITY_PATCH.md), due 2026-12-16.

```bash
python -m venv .venv-e2e
. .venv-e2e/bin/activate
python -m pip install -r e2e/requirements.txt
python -m playwright install chromium
python -m pytest -q e2e
```

Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` if Chromium is installed outside Playwright's browser directory.

## Stack and scope

Next.js, React, TypeScript, Tailwind CSS, Lucide icons, local JSON, and `localStorage`. There is no account, server, or retailer feed. The repository contains hosting configuration, but no public deployment is verified here.
