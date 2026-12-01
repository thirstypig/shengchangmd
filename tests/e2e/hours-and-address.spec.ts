import { test, expect } from '@playwright/test';
import { practice } from '../../src/data/practice';
import { getTranslation } from '../../src/i18n/locales';
import { LOCALES, prefix } from './helpers';

/*
  Flow 2: find the hours and the address. Every fact is read from practice.ts
  (and, for Chinese, from locales.ts, which is where the Chinese hours live),
  never typed into this file.
*/

/** '09:00' -> '9:00', '13:00' -> '1:00': the clock digits a 12-hour display shows. */
const clock12 = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')}`;
};

function expectedHours(locale: (typeof LOCALES)[number]) {
  return locale === 'en'
    ? [practice.hours.weekday, practice.hours.weekend]
    : [getTranslation(locale, 'hoursWeekday'), getTranslation(locale, 'hoursWeekend')];
}

// The Chinese hours are hand-written strings in locales.ts, not derived from
// practice.hours. This is the check that they still state the same times: the
// hours were once stored in seven places and drifted (CLAUDE.md, Office hours).
test('the Chinese hours strings state the same clock times as practice.ts', () => {
  for (const locale of ['zh-hant', 'zh-hans'] as const) {
    const weekday = getTranslation(locale, 'hoursWeekday');
    expect(weekday, locale).toContain(clock12(practice.hours.opens));
    expect(weekday, locale).toContain(clock12(practice.hours.closes));
  }
});

for (const locale of LOCALES) {
  test(`${locale}: /hours/ shows the hours`, async ({ page }) => {
    const res = await page.goto(`${prefix(locale)}/hours/`);
    expect(res?.status()).toBe(200);
    const list = page.locator('main .hours-list');
    for (const line of expectedHours(locale)) {
      await expect(list).toContainText(line);
    }
  });

  test(`${locale}: /location/ shows the hours, address and phone, and directions derive from the address`, async ({ page }) => {
    const res = await page.goto(`${prefix(locale)}/location/`);
    expect(res?.status()).toBe(200);
    const main = page.locator('main');

    for (const line of expectedHours(locale)) {
      await expect(main.locator('.hours-box')).toContainText(line);
    }
    await expect(main.locator('.address-text')).toHaveText(practice.address);

    const digits = practice.phone.replace(/\D/g, '');
    const phone = main.locator('a.contact-link[href^="tel:"]');
    await expect(phone).toContainText(practice.phone);
    expect((await phone.getAttribute('href'))!.replace(/\D/g, '')).toMatch(new RegExp(`^1?${digits}$`));

    // Built the way location.astro builds them, from practice.address alone.
    const q = encodeURIComponent(practice.address);
    const directions = main.locator('.directions-group a.directions-link');
    await expect(directions).toHaveCount(2);
    await expect(directions.nth(0)).toHaveAttribute('href', `https://www.google.com/maps/dir/?api=1&destination=${q}`);
    await expect(directions.nth(1)).toHaveAttribute('href', `https://maps.apple.com/?daddr=${q}`);
    for (const a of await directions.all()) {
      await expect(a).toBeVisible();
      await expect(a).toHaveAttribute('target', '_blank');
    }
    // The embedded map is the same address, not a stored place id or coordinate.
    await expect(main.locator('iframe')).toHaveAttribute('src', `https://www.google.com/maps?q=${q}&output=embed`);
  });
}
