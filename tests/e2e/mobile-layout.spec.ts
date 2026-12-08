import { test, expect } from '@playwright/test';
import { practice } from '../../src/data/practice';
import { LOCALES, prefix } from './helpers';

/*
  Flow 5: phone widths. (The plan's flow 5, the About-page lightbox, went
  away with the gallery in PR #103.)

  At 320px (iPhone SE, and what 200% zoom on a 640px window gives) and 390px
  (current iPhones): nothing may stick out past the right edge, and the sticky
  call bar, which exists only below the md breakpoint, must be on screen with
  a tap target of at least 44x44 CSS px (WCAG 2.5.5).
*/

const PAGES = ['/', '/about/', '/services/', '/immigration-medical-exam/', '/hours/', '/location/'];
const WIDTHS = [320, 390];
const HEIGHT = 700;
const TEL = `tel:+1${practice.phone.replace(/\D/g, '')}`;

/*
  The same check at the site's own larger text sizes (A+: 125%, 150%), which
  the test above never set. Found 2026-12-08, live and identical on
  production: the hero's text column (a flex item, min-width: auto) grew to
  its h1's longest word and pushed the page 78px sideways; the services
  page's letterspaced call buttons could not shrink below "REQUIREMENTS";
  and the contact page's email address spilled 96px out of its button. The
  readers who press A+ are the ones who met all three. Text that overflows a
  box which itself fits (the email) is named too, since no element sticks out.
*/
const SCALED_PAGES = [...PAGES, '/contact/', '/insurance/'];
for (const locale of LOCALES) {
  test(`${locale}: nothing overflows sideways at 125% and 150% text, at 320 and 390px`, async ({ page }) => {
    const failures: string[] = [];
    let checked = 0;
    for (const scale of [1, 2]) {
      await page.addInitScript((i) => localStorage.setItem('font-scale-index', String(i)), scale);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: HEIGHT });
        for (const p of SCALED_PAGES) {
          const path = `${prefix(locale)}${p}`;
          await page.goto(path);
          const o = await page.evaluate(() => {
            const d = document.documentElement;
            const applied = getComputedStyle(d).getPropertyValue('--font-scale').trim();
            let widest = '';
            let max = d.clientWidth;
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            for (let n = walker.nextNode(); n; n = walker.nextNode()) {
              if (!n.textContent?.trim()) continue;
              const r = document.createRange();
              r.selectNodeContents(n);
              for (const x of r.getClientRects()) {
                if (x.width > 0 && x.right > max + 0.5) {
                  max = x.right;
                  widest = `"${n.textContent.trim().slice(0, 30)}" in ${n.parentElement?.tagName.toLowerCase()}`;
                }
              }
            }
            return { over: d.scrollWidth - d.clientWidth, widest, applied };
          });
          checked++;
          // Guards the guard: at 100% this test would pass on the old site.
          const want = ['1.25', '1.5'][scale - 1];
          if (o.applied !== want) failures.push(`${path}: --font-scale is ${o.applied || 'unset'}, expected ${want}`);
          if (o.over > 0) failures.push(`${[125, 150][scale - 1]}% @${width} ${path}: ${o.over}px sideways (widest text: ${o.widest || 'none'})`);
        }
      }
    }
    expect(checked, 'pages checked').toBe(2 * WIDTHS.length * SCALED_PAGES.length);
    expect(failures, failures.join('\n')).toEqual([]);
  });
}

for (const locale of LOCALES) {
  for (const width of WIDTHS) {
    test.describe(`${locale} at ${width}px`, () => {
      test.beforeEach(async ({ page }) => page.setViewportSize({ width, height: HEIGHT }));

      test('nothing overflows the viewport sideways', async ({ page }) => {
        // Fixed 2026-11-30: at 320px the English wordmark pushed the menu
        // button 11px off-screen. Header.astro steps it down below 360px.

        for (const p of PAGES) {
          const path = `${prefix(locale)}${p}`;
          const res = await page.goto(path);
          expect(res?.status(), path).toBe(200);
          const o = await page.evaluate(() => {
            const d = document.documentElement;
            // Name the widest offender so a failure says where to look.
            let widest = '';
            let max = d.clientWidth;
            for (const el of document.body.querySelectorAll('*')) {
              const r = el.getBoundingClientRect();
              if (r.width > 0 && r.right > max + 0.5) {
                max = r.right;
                widest = el.id ? `#${el.id}` : `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`;
              }
            }
            return { scrollWidth: d.scrollWidth, clientWidth: d.clientWidth, widest };
          });
          expect(o.scrollWidth, `${path}: scrollWidth > clientWidth (widest: ${o.widest})`).toBeLessThanOrEqual(o.clientWidth);
        }
      });

      test('the sticky call bar is on screen, uncovered, and at least 44x44', async ({ page }) => {
        for (const p of PAGES) {
          const path = `${prefix(locale)}${p}`;
          await page.goto(path);
          const link = page.locator('.sticky-call-bar a.sticky-call-link');
          await expect(link, path).toBeVisible();
          await expect(link, path).toHaveAttribute('href', TEL);
          const box = (await link.boundingBox())!;
          expect(box.width, `${path}: tap target width`).toBeGreaterThanOrEqual(44);
          expect(box.height, `${path}: tap target height`).toBeGreaterThanOrEqual(44);
          expect(box.y, `${path}: bar top inside viewport`).toBeGreaterThanOrEqual(0);
          expect(box.y + box.height, `${path}: bar bottom inside viewport`).toBeLessThanOrEqual(HEIGHT);
          expect(box.x, `${path}: bar left inside viewport`).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width, `${path}: bar right inside viewport`).toBeLessThanOrEqual(width);

          // Nothing sits on top of it: the element at its center is the link.
          const onTop = await link.evaluate((el) => {
            const r = el.getBoundingClientRect();
            const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return !!hit && (hit === el || el.contains(hit));
          });
          expect(onTop, `${path}: something covers the call bar`).toBe(true);

          // Still there after scrolling to the bottom of a long page.
          await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
          const after = (await link.boundingBox())!;
          expect(after.y + after.height, `${path}: bar bottom after scrolling`).toBeLessThanOrEqual(HEIGHT);
          expect(after.y, `${path}: bar top after scrolling`).toBeGreaterThanOrEqual(0);
        }
      });
    });
  }
}
