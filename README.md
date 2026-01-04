# Ticket War (Antrean Logam Mulia)

This project automates booking a queue number on https://antrean.logammulia.com.

## Setup

```bash
npm install
npx playwright install chromium
cp .env.example .env
```

Fill in `.env` with your credentials and desired region name.

## Run

```bash
npm start
```

Optional flags are controlled via `.env`:
- `REGION_NAME` to pick a specific location (recommended).
- `SLOT_TEXT` regex to match the slot button text.
- `HEADLESS=false` to see the browser for debugging.
- `HUMAN_MODE=true` to slow typing and run headful by default.
- `TYPE_DELAY_MS=75` to control typing delay when `HUMAN_MODE=true`.
- `DRY_RUN=true` to stop after login.
- `AUTO_CONFIRM=true` if the site requires a final confirmation button.
- `LOCALE` and `TIMEZONE_ID` to align browser locale/timezone with Jakarta.

Screenshots are saved under `artifacts/`.

## Cron (WIB / Jakarta)

Example cron entry to run every minute between 06:00-06:59 WIB:

```cron
CRON_TZ=Asia/Jakarta
* 6 * * * /usr/bin/env bash -lc 'cd /home/adam-purnomo/repository/ticketwar && /usr/bin/node scripts/antrean.js >> /home/adam-purnomo/repository/ticketwar/artifacts/cron.log 2>&1'
```

Adjust the path and frequency as needed.
