#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

require('dotenv').config();

const LOGIN_URL = process.env.LOGIN_URL || 'https://antrean.logammulia.com/login';
const EMAIL = process.env.EMAIL;
const PASSWORD = process.env.PASSWORD;
const REGION_NAME = process.env.REGION_NAME;
const HUMAN_MODE = (process.env.HUMAN_MODE || 'false') === 'true';
const HEADLESS = (process.env.HEADLESS || (HUMAN_MODE ? 'false' : 'true')) !== 'false';
const TIMEOUT_MS = Number(process.env.TIMEOUT_MS || '30000');
const SLOWMO_MS = Number(process.env.SLOWMO_MS || (HUMAN_MODE ? '75' : '0'));
const TYPE_DELAY_MS = Number(process.env.TYPE_DELAY_MS || (HUMAN_MODE ? '75' : '0'));
const DRY_RUN = (process.env.DRY_RUN || 'false') === 'true';
const SCREENSHOTS = (process.env.SCREENSHOTS || 'true') !== 'false';
const SLOT_TEXT = process.env.SLOT_TEXT || 'Pilih|Tersedia|Available|Select';
const AUTO_CONFIRM = (process.env.AUTO_CONFIRM || 'false') === 'true';
const CONFIRM_TEXT = process.env.CONFIRM_TEXT || 'Konfirmasi|Submit|Simpan|Ambil';
const LOCALE = process.env.LOCALE || 'id-ID';
const TIMEZONE_ID = process.env.TIMEZONE_ID || 'Asia/Jakarta';

if (!EMAIL || !PASSWORD) {
  console.error('Missing EMAIL or PASSWORD in .env');
  process.exit(1);
}

const artifactsDir = path.join(__dirname, '..', 'artifacts');
fs.mkdirSync(artifactsDir, { recursive: true });

function timestamp() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

async function maybeScreenshot(page, label) {
  if (!SCREENSHOTS) return;
  const filename = path.join(artifactsDir, `${timestamp()}-${label}.png`);
  await page.screenshot({ path: filename, fullPage: true });
  console.log(`Saved screenshot: ${filename}`);
}

async function fillFirst(locators, value, label) {
  for (const locator of locators) {
    if (await locator.count()) {
      const target = locator.first();
      if (await target.isVisible()) {
        if (TYPE_DELAY_MS > 0) {
          await target.click();
          await target.fill('');
          await target.type(value, { delay: TYPE_DELAY_MS });
        } else {
          await target.fill(value);
        }
        console.log(`Filled ${label}`);
        return;
      }
    }
  }
  throw new Error(`Unable to find ${label} field`);
}

async function clickFirst(locators, label) {
  for (const locator of locators) {
    if (await locator.count()) {
      const target = locator.first();
      if (await target.isVisible()) {
        await target.click();
        console.log(`Clicked ${label}`);
        return;
      }
    }
  }
  throw new Error(`Unable to find ${label}`);
}

async function chooseRegion(page) {
  if (REGION_NAME) {
    const regionRegex = new RegExp(REGION_NAME, 'i');
    const regionText = page.getByText(regionRegex, { exact: false });
    if (await regionText.count()) {
      await regionText.first().click();
      console.log(`Selected region: ${REGION_NAME}`);
      return;
    }
    const regionButtons = page.locator('button, [role="button"], a').filter({ hasText: regionRegex });
    if (await regionButtons.count()) {
      await regionButtons.first().click();
      console.log(`Selected region: ${REGION_NAME}`);
      return;
    }
    throw new Error(`Region not found: ${REGION_NAME}`);
  }

  const regionCandidates = page.locator('button, [role="button"], a');
  const count = await regionCandidates.count();
  for (let i = 0; i < count; i += 1) {
    const item = regionCandidates.nth(i);
    if (await item.isVisible()) {
      await item.click();
      console.log('Selected first visible region option');
      return;
    }
  }
  throw new Error('No region options found');
}

async function chooseSlot(page) {
  const slotRegex = new RegExp(SLOT_TEXT, 'i');
  const slotButtons = page.locator('button, [role="button"], a').filter({ hasText: slotRegex });
  const count = await slotButtons.count();
  for (let i = 0; i < count; i += 1) {
    const button = slotButtons.nth(i);
    if (!(await button.isVisible())) continue;
    if (await button.isDisabled()) continue;
    await button.click();
    console.log('Selected an available slot');
    return;
  }
  throw new Error('No available slot button found');
}

async function maybeConfirm(page) {
  if (!AUTO_CONFIRM) return;
  const confirmRegex = new RegExp(CONFIRM_TEXT, 'i');
  const confirmButton = page.locator('button, [role="button"], a').filter({ hasText: confirmRegex });
  if (await confirmButton.count()) {
    await confirmButton.first().click();
    console.log('Clicked confirmation button');
  }
}

async function run() {
  const browser = await chromium.launch({ headless: HEADLESS, slowMo: SLOWMO_MS });
  const context = await browser.newContext({ locale: LOCALE, timezoneId: TIMEZONE_ID });
  const page = await context.newPage();
  page.setDefaultTimeout(TIMEOUT_MS);

  try {
    console.log(`Opening ${LOGIN_URL}`);
    await page.goto(LOGIN_URL, { waitUntil: 'domcontentloaded' });

    await fillFirst([
      page.getByLabel(/email/i),
      page.locator('input[type="email"]'),
      page.locator('input[name="email"]'),
      page.locator('input[placeholder*="mail" i]'),
      page.locator('input[autocomplete="username"]'),
    ], EMAIL, 'email');

    await fillFirst([
      page.getByLabel(/password/i),
      page.locator('input[type="password"]'),
      page.locator('input[name="password"]'),
      page.locator('input[autocomplete="current-password"]'),
    ], PASSWORD, 'password');

    await clickFirst([
      page.getByRole('button', { name: /masuk|login|sign in/i }),
      page.locator('button:has-text("Masuk")'),
      page.locator('button:has-text("Login")'),
    ], 'login');

    await page.waitForTimeout(1500);

    if (DRY_RUN) {
      console.log('Dry run enabled; stopping after login.');
      await maybeScreenshot(page, 'after-login');
      return;
    }

    await clickFirst([
      page.getByRole('button', { name: /ambil.*antrian/i }),
      page.getByRole('link', { name: /ambil.*antrian/i }),
      page.locator('button:has-text("Ambil")'),
      page.locator('a:has-text("Ambil")'),
    ], 'ambil nomor antrian');

    await page.waitForTimeout(1000);

    await chooseRegion(page);

    await page.waitForTimeout(1000);

    await chooseSlot(page);

    await maybeConfirm(page);

    await page.waitForTimeout(1500);
    await maybeScreenshot(page, 'after-booking');
    console.log('Done');
  } catch (error) {
    console.error('Failed:', error.message);
    await maybeScreenshot(page, 'error');
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

run();
