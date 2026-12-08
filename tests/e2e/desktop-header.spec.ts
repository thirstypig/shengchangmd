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

/*
  Design review, 2026-12-07: the home hero's call button was an outline beside
  the header's filled number, two styles for one action. It is filled with
  --brand-fill too, in both themes, at phone and desktop widths.
*/
for (const locale of LOCALES) {
  for (const theme of ['light', 'dark'] as const) {
    test(`${locale} ${theme}: the home hero call button is filled like the header's`, async ({ page }) => {
      await setTheme(page, theme);
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`${prefix(locale)}/`);
        const link = page.locator('[data-hero-cta] a.call-button');
        await expect(link, `@${width}`).toBeVisible();
        await expect(link, `@${width}`).toHaveAttribute('href', practice.phoneHref);
        const bg = await link.evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(bg, `@${width} background`).toBe(await resolveToken(page, '--brand-fill'));
      }
    });
  }
}

/*
  Owner, 2026-12-07 (from the design review): every header control is at least
  44x44 CSS px below 1280px. From 1280 the one-row header with visible links
  has no room for them (it overran its row by ~25px on macOS and pushed the
  call button off screen in CI's Linux WebKit), so there the owner chose the
  previous compact size, and the check is that every control sits inside the
  header's own row, not merely inside the viewport: the overrun was invisible
  to a viewport check on a Mac. They were 32px (text size, theme) and 40px
  (language links), sized against "the 24px AAA minimum", which is wrong: 24px
  is WCAG 2.2 AA (2.5.8); AAA (2.5.5) is 44px. Many of this practice's
  patients are older, and these controls exist for them.

  Every rendered control counts, and each must also lie inside the viewport.
  The first version of this test skipped controls that failed a hit test, and
  so skipped the one it most needed: at 320px the 44px "−" button was pushed
  off the LEFT edge, where nothing scrolls and scrollWidth-based overflow
  checks cannot see it. Found by looking at a screenshot.
*/
const TARGET_WIDTHS = [320, 390, 768, 1024];
const ROW_CHECK_WIDTHS = [1280, 1440];
const TARGET_SELECTOR = '.font-size-btn, .theme-toggle, .language-link, #mobile-menu-toggle, [data-header-call] a';

for (const locale of LOCALES) {
  test(`${locale}: header controls are at least 44x44 below 1280`, async ({ page }) => {
    const small: string[] = [];
    let checked = 0;
    for (const width of TARGET_WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`${prefix(locale)}/`);
      const boxes = await page.$$eval(TARGET_SELECTOR, (els) =>
        els
          .map((el) => {
            const r = el.getBoundingClientRect();
            const rendered = r.width > 0 && r.height > 0 && (el as HTMLElement).checkVisibility({ visibilityProperty: true });
            const inside = r.left >= 0 && r.right <= window.innerWidth;
            return { rendered, inside, w: r.width, h: r.height, left: r.left, right: r.right, name: el.getAttribute('aria-label') || el.textContent?.trim() || el.className };
          })
          .filter((b) => b.rendered),
      );
      checked += boxes.length;
      for (const b of boxes) {
        if (b.w < 44 || b.h < 44) small.push(`@${width} "${b.name}" ${Math.round(b.w)}x${Math.round(b.h)}`);
        if (!b.inside) small.push(`@${width} "${b.name}" outside the viewport (${Math.round(b.left)}..${Math.round(b.right)})`);
      }
    }
    expect(checked, 'controls found (so this cannot pass on an empty header)').toBeGreaterThan(TARGET_WIDTHS.length * 5);
    expect(small, 'controls under 44x44 or off screen').toEqual([]);
  });
}

/*
  The site's own A+ control scales the root font size to 125% and 150%. Before
  2026-12-07 the desktop row was flex-nowrap, so at 125% it overran by 227px
  and the page scrolled sideways 157px at 1280 (387px at 150%): the control
  built for older patients broke the layout for them. The row now wraps when
  it must, so at every text size and width no control may leave the row and
  the page may not scroll sideways. (At 100% it is still one row; the
  one-row test above.)
*/
const FONT_SCALE_INDEXES = [0, 1, 2]; // 100%, 125%, 150% (FontSizeControl SCALE_STEPS)

for (const locale of LOCALES) {
  test(`${locale}: at every text size, header controls stay inside the row`, async ({ page }) => {
    const over: string[] = [];
    for (const idx of FONT_SCALE_INDEXES) for (const width of [1024, ...ROW_CHECK_WIDTHS]) {
      await page.setViewportSize({ width, height: 800 });
      await page.addInitScript((i) => localStorage.setItem('font-scale-index', String(i)), idx);
      await page.goto(`${prefix(locale)}/`);
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (scroll > 0) over.push(`@${width} scale#${idx}: page scrolls sideways ${scroll}px`);
      const r = await page.evaluate((sel) => {
        const row = document.querySelector('header [data-header-tools]')!.parentElement!;
        const cs = getComputedStyle(row);
        const box = row.getBoundingClientRect();
        const left = box.left + parseFloat(cs.paddingLeft);
        const right = box.right - parseFloat(cs.paddingRight);
        const els = [...document.querySelectorAll(sel)].filter((el) => {
          const b = el.getBoundingClientRect();
          return b.width > 0 && (el as HTMLElement).checkVisibility({ visibilityProperty: true });
        });
        return { left, right, n: els.length, items: els.map((el) => { const b = el.getBoundingClientRect(); return { name: el.getAttribute('aria-label') || el.textContent?.trim() || '', l: b.left, r: b.right }; }) };
      }, TARGET_SELECTOR);
      expect(r.n, `@${width} controls found`).toBeGreaterThanOrEqual(5);
      for (const it of r.items) if (it.l < r.left - 0.5 || it.r > r.right + 0.5) over.push(`@${width} scale#${idx} "${it.name}" ${Math.round(it.l)}..${Math.round(it.r)} outside row ${Math.round(r.left)}..${Math.round(r.right)}`);
    }
    expect(over, 'controls overrunning the header row').toEqual([]);
  });
}
