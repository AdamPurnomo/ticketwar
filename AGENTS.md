# AGENTS.md

## Project Summary
This repo automates queue booking on https://antrean.logammulia.com using Playwright.
Primary script: `scripts/antrean.js`.

## Setup
```bash
npm install
npx playwright install chromium
cp .env.example .env
```
Fill `.env` with real `EMAIL`, `PASSWORD`, and `REGION_NAME`.

## Run
```bash
npm start
```
Human-like mode (slower typing + headful):
```bash
HUMAN_MODE=true HEADLESS=false TYPE_DELAY_MS=75 SLOWMO_MS=75 npm start
```

## Config (.env)
Required:
- `EMAIL`
- `PASSWORD`

Common options:
- `REGION_NAME` (e.g., `BELM Antam Bekasi`)
- `SLOT_TEXT` (regex for slot buttons)
- `AUTO_CONFIRM` + `CONFIRM_TEXT`
- `HUMAN_MODE`, `TYPE_DELAY_MS`, `HEADLESS`, `SLOWMO_MS`
- `LOCALE`, `TIMEZONE_ID`

## Behavior
- Opens login page and fills credentials.
- Clicks “Ambil nomor antrian”.
- Selects region and first available slot.
- Optional confirmation step.
- Saves screenshots to `artifacts/`.

## Troubleshooting
If login fails with “Unable to find email field”, check the screenshot in `artifacts/`.
Possible causes:
- Time gate (site open only around 06:00–07:00 WIB).
- Access denied / bot challenge / maintenance page.
- Login form inside iframe or different field labels.

## Cron Example (WIB)
```cron
CRON_TZ=Asia/Jakarta
* 6 * * * /usr/bin/env bash -lc 'cd /home/adam-purnomo/repository/ticketwar && /usr/bin/node scripts/antrean.js >> /home/adam-purnomo/repository/ticketwar/artifacts/cron.log 2>&1'
```

## Notes
- Do not print or commit `.env` credentials.
- Avoid bypassing anti-bot or access controls.
