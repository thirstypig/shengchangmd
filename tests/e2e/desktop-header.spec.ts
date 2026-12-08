import { test, expect } from '@playwright/test';
import { practice } from '../../src/data/practice';
import { getTranslation } from '../../src/i18n/locales';
import { LOCALES, prefix, setTheme, resolveToken } from './helpers';

/*
  Owner, 2026-12-07: one row of buttons in the header, not two.

  From 1280px every visible header control (wordmark, nav links, text size,
  language, theme, Call Now) sits on one line: their vertical centers agree.
  Between 1024 and 1279 the links move into the menu, which keeps the row to
  one line there too.

  The tablet widths guard the defect this change fixed: on production before
  PR #109, English pages scrolled sideways by 164px at 768 and 42px at 900.
*/

const ROW_WIDTHS = [1024, 1280, 1440];
const TABLET_WIDTHS = [768, 900, 1024];

for (const locale of LOCALES) {
  for (const width of ROW_WIDTHS) {
    test(`${locale} at ${width}px: the header is one row`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`${prefix(locale)}/`);
      const centers = await page.locator('header a, header button').evaluateAll((els) =>
        els
          // A hit test, not a size check: the collapsed menu's links keep a
          // box while nothing paints them, so only count a control that is
          // what a pointer at its own center would actually reach.
          .filter((el) => {
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) return false;
            const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return !!hit && (hit === el || el.contains(hit));
          })
          .map((el) => {
            const r = el.getBoundingClientRect();
            return Math.round(r.top + r.height / 2);
          }),
      );
      expect(centers.length).toBeGreaterThanOrEqual(width >= 1280 ? 12 : 7);
      expect(Math.max(...centers) - Math.min(...centers), `centers: ${centers.join(', ')}`).toBeLessThanOrEqual(12);
    });
  }
  for (const width of TABLET_WIDTHS) {
    test(`${locale} at ${width}px: nothing overflows sideways`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`${prefix(locale)}/`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}

/*
  Owner, 2026-12-07 (from the design review): the header's Call Now is a FILLED
  button showing the phone number from 768px up. It had been an outline, the
  weakest-looking control on the page, and on a desktop a tel: link can't be
  tapped, so the number has to be readable to be dialed. It fills with
  --brand-fill (which does not invert) in both themes, and its accessible name
  still starts with the localized call label.
*/
for (const locale of LOCALES) {
  for (const theme of ['light', 'dark'] as const) {
    test(`${locale} ${theme}: the header call button is filled and shows the number`, async ({ page }) => {
      await setTheme(page, theme);
      for (const width of [768, 1024, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`${prefix(locale)}/`);
        const link = page.locator('[data-header-call] a');
        await expect(link, `@${width}`).toBeVisible();
        await expect(link, `@${width}`).toHaveAttribute('href', practice.phoneHref);
        await expect(link, `@${width}`).toContainText(practice.phone);
        const name = await link.evaluate((el) => el.getAttribute('aria-label') ?? el.textContent ?? '');
        expect(name.startsWith(getTranslation(locale, 'header.callLabel')), `@${width} accessible name: ${name}`).toBe(true);
        const bg = await link.evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(bg, `@${width} background`).toBe(await resolveToken(page, '--brand-fill'));
      }
    });
  }
}
