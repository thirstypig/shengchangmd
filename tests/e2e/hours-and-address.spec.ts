import { test, expect, type Page } from '@playwright/test';
import { practice } from '../../src/data/practice';
import { getTranslation } from '../../src/i18n/locales';
import { LOCALES, prefix, setTheme, freezeTransitions, contrastOf, resolveToken } from './helpers';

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

/*
  A clock time must never break across lines. On 2026-12-07 the zh-hant
  location page at 390px rendered 「上午9:00 – 下」 on one line and 「午1:00」
  on the next: Chinese text may break between any two characters, so 下午
  ("p.m.") was split from itself, and from its time. The hours render in about
  seven places per locale (the footer on every page, location, hours, contact,
  insurance, services, the I-693 page), so every one is checked, at every
  width the layout changes at. A time is "split" if the client rects of its
  text range sit on more than one line.
*/
const HOURS_PAGES = ['/', '/services/', '/immigration-medical-exam/', '/hours/', '/location/', '/contact/', '/insurance/'];
const HOURS_WIDTHS = [320, 390, 768, 1280];

/** The time tokens that must stay whole: 上午9:00 / 下午1:00, or 9:00 AM / 1:00 PM. */
function timeTokens(locale: (typeof LOCALES)[number]): string[] {
  const weekday = locale === 'en' ? practice.hours.weekday : getTranslation(locale, 'hoursWeekday');
  const tokens = weekday.match(locale === 'en' ? /\d{1,2}:\d{2}\s?[AP]M/g : /[上下]午\d{1,2}:\d{2}/g) ?? [];
  return tokens;
}

/** The whole range, opening time to closing time, as the hours string has
 *  it: 上午9:00 – 下午1:00, or 9:00 AM – 1:00 PM. */
function rangeToken(locale: (typeof LOCALES)[number]): string {
  const weekday = locale === 'en' ? practice.hours.weekday : getTranslation(locale, 'hoursWeekday');
  const [open, close] = timeTokens(locale);
  return weekday.slice(weekday.indexOf(open!), weekday.indexOf(close!) + close!.length);
}

/** Every rendered occurrence of each token on every hours page and width,
 *  with the number of lines it spans. */
async function measure(page: Page, locale: (typeof LOCALES)[number], tokens: string[]) {
  const splits: string[] = [];
  let seen = 0;
  for (const width of HOURS_WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    for (const p of HOURS_PAGES) {
      const path = `${prefix(locale)}${p}`;
      await page.goto(path);
      const found = await page.evaluate((toks) => {
        const out: { token: string; lines: number; context: string }[] = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const text = n.textContent ?? '';
          for (const tok of toks) {
            for (let i = text.indexOf(tok); i !== -1; i = text.indexOf(tok, i + 1)) {
              const r = document.createRange();
              r.setStart(n, i);
              r.setEnd(n, i + tok.length);
              const rects = [...r.getClientRects()].filter((x) => x.width > 0 && x.height > 0);
              if (rects.length === 0) continue; // not rendered (e.g. a collapsed menu)
              const tops = rects.map((x) => Math.round(x.top));
              const lines = new Set(tops.map((t) => Math.round(t / 4))).size;
              out.push({ token: tok, lines, context: text.trim().slice(0, 40) });
            }
          }
        }
        return out;
      }, tokens);
      seen += found.length;
      for (const f of found) if (f.lines > 1) splits.push(`${path} @${width}px: 「${f.token}」 in "${f.context}"`);
    }
  }
  expect(seen, 'rendered hours found (so this cannot pass on an empty page)').toBeGreaterThan(HOURS_PAGES.length * HOURS_WIDTHS.length);
  return splits;
}

for (const locale of LOCALES) {
  test(`${locale}: no clock time breaks across lines, on any page or width`, async ({ page }) => {
    const tokens = timeTokens(locale);
    expect(tokens.length, 'time tokens found in the hours string').toBe(2);
    expect(await measure(page, locale, tokens), 'times broken across lines').toEqual([]);
  });

  // Design review, 2026-12-07: with each time whole, phones still broke the
  // range at the dash, 「週一至週五 上午9:00 –」 / 「下午1:00」. The range now
  // holds together and the only break left is after the day label.
  test(`${locale}: the hours range stays on one line, on any page or width`, async ({ page }) => {
    const range = rangeToken(locale);
    expect(range, 'range read from the hours string').toMatch(/–/);
    expect(await measure(page, locale, [range]), 'hours range broken across lines').toEqual([]);
  });
}

// Design review, 2026-12-07: /location/ at desktop width showed three filled
// red buttons (the header's number, Google directions, and the full-hours
// link), so none read as the primary action. The hours link is an outline
// now, like the site's other secondary links, and stays legible at rest and
// on hover in both themes.
for (const locale of LOCALES) {
  for (const theme of ['light', 'dark'] as const) {
    test(`${locale} ${theme}: /location/'s full-hours link is an outline, legible at rest and on hover`, async ({ page }) => {
      await setTheme(page, theme);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`${prefix(locale)}/location/`);
      await freezeTransitions(page);
      const link = page.locator('main a.hours-link');
      await expect(link).toHaveAttribute('href', `${prefix(locale)}/hours/`);
      const style = await link.evaluate((el) => {
        const c = getComputedStyle(el);
        return { bg: c.backgroundColor, color: c.color, border: c.borderTopColor, width: c.borderTopWidth };
      });
      expect(style.bg, 'background at rest').toBe('rgba(0, 0, 0, 0)');
      const brand = await resolveToken(page, '--brand');
      expect(style.color, 'label').toBe(brand);
      expect(style.border, 'border').toBe(brand);
      expect(style.width, 'border width').not.toBe('0px');
      const AA = 4.5;
      const rest = await contrastOf(link);
      expect(rest.ratio, `at rest: ${rest.fg} on ${rest.bg.join(' / ')}`).toBeGreaterThanOrEqual(AA);
      await link.hover();
      const hover = await contrastOf(link);
      expect(hover.ratio, `on hover: ${hover.fg} on ${hover.bg.join(' / ')}`).toBeGreaterThanOrEqual(AA);
    });
  }
}
