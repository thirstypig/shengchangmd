import { test, expect, type Page } from '@playwright/test';
import { LOCALES, prefix, resolveToken, setTheme } from './helpers';

/*
  Flow 4: the theme toggle, and the fill/text split behind the Color rule in
  CLAUDE.md. `--brand` inverts (light text in dark mode); `--brand-fill` does
  not. A large surface filled with `--brand` in dark mode is a pale pink
  banner that passes every contrast check at 8.32:1. Only a browser that
  resolves both tokens can tell which one a surface is actually using.

  The home hero is NOT a branded surface: it renders the name chop on a
  neutral gradient (HeroSection, media="chop"). The branded hero is the
  insurance page's, which is the one that turned pink on 2026-08-19, so that
  is the hero asserted here, alongside the sticky call bar's fill.
*/

const theme = (page: Page) => page.locator('html');

test.describe('toggle', () => {
  for (const scheme of ['light', 'dark'] as const) {
    const flipped = scheme === 'light' ? 'dark' : 'light';
    test.describe(`OS prefers ${scheme}`, () => {
      test.use({ colorScheme: scheme });

      test(`starts ${scheme}, the toggle switches to ${flipped}, and the choice survives a reload and navigation`, async ({ page }) => {
        await page.goto('/');
        await expect(theme(page)).toHaveAttribute('data-theme', scheme);
        const bgBefore = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);

        const toggle = page.locator('#theme-toggle');
        await toggle.click();
        await expect(theme(page)).toHaveAttribute('data-theme', flipped);
        await expect(toggle).toHaveAttribute('aria-pressed', String(flipped === 'dark'));
        const bgAfter = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        expect(bgAfter, 'the page surface actually changed').not.toBe(bgBefore);

        // The OS still prefers `scheme`; only the stored choice can keep `flipped`.
        await page.reload();
        await expect(theme(page)).toHaveAttribute('data-theme', flipped);
        await expect(toggle).toHaveAttribute('aria-pressed', String(flipped === 'dark'));

        await page.goto('/zh-hant/hours/');
        await expect(theme(page)).toHaveAttribute('data-theme', flipped);

        // And back again.
        await page.locator('#theme-toggle').click();
        await page.reload();
        await expect(theme(page)).toHaveAttribute('data-theme', scheme);
      });
    });
  }
});

for (const locale of LOCALES) {
  test.describe(`${locale}, dark`, () => {
    test.beforeEach(async ({ page }) => setTheme(page, 'dark'));

    test('the insurance hero is filled with --brand-fill, not --brand', async ({ page }) => {
      await page.goto(`${prefix(locale)}/insurance/`);
      await expect(theme(page)).toHaveAttribute('data-theme', 'dark');
      const [fill, fillStrong, brand] = await Promise.all(
        ['--brand-fill', '--brand-fill-strong', '--brand'].map((t) => resolveToken(page, t)),
      );
      // If these ever coincide the assertion below proves nothing.
      expect(brand).not.toBe(fill);
      expect(brand).not.toBe(fillStrong);

      const hero = page.locator('main .hero-section').first();
      await expect(hero).toBeVisible();
      const img = await hero.evaluate((el) => getComputedStyle(el).backgroundImage);
      expect(img, 'hero gradient').toContain(fill);
      expect(img, 'hero gradient').toContain(fillStrong);
      expect(img, 'hero gradient').not.toContain(brand);
    });

    test('the sticky call bar is filled with --brand-fill, not --brand', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`${prefix(locale)}/`);
      const fill = await resolveToken(page, '--brand-fill');
      const brand = await resolveToken(page, '--brand');
      expect(brand).not.toBe(fill);
      const bg = await page.locator('.sticky-call-link').evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(bg).toBe(fill);
    });
  });
}
