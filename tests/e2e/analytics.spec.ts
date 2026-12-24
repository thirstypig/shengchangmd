import { test, expect } from '@playwright/test';
import { LOCALES, prefix } from './helpers';
import { GA4_MEASUREMENT_ID, measurementIdOrNull } from '../../src/data/analytics';

// GA4 (James, 2026-12-23). Every page built on BaseLayout loads the tag once;
// the privacy page discloses it; the unlisted schedule page never loads it.
const id = measurementIdOrNull(GA4_MEASUREMENT_ID);
const PAGES = ['/', '/about/', '/services/', '/immigration-medical-exam/', '/hours/', '/location/', '/contact/', '/insurance/', '/new-patients/'];

const GOOGLE = /google-analytics\.com|googletagmanager\.com/;

for (const locale of LOCALES) {
  for (const path of PAGES) {
    const url = `${prefix(locale)}${path}`;
    test(`${url}: GA4 snippet ${id ? 'once, silent off the live site' : 'absent'}`, async ({ page }) => {
      const toGoogle: string[] = [];
      page.on('request', (r) => GOOGLE.test(r.url()) && toGoogle.push(r.url()));
      await page.goto(url);
      await page.waitForLoadState('networkidle');
      const html = await page.content();
      expect(html.split('googletagmanager.com/gtag/js?id=').length - 1).toBe(id ? 1 : 0);
      if (id) expect(html).toContain(`gtag/js?id=${id}`);
      // localhost is not a production host: nothing may reach Google from tests.
      expect(toGoogle).toEqual([]);
    });
  }
}

// The same built page, served as if from the live domain, does load the tag.
test(`on shengchangmd.com the home page loads gtag.js ${id ? 'for the property' : 'never'}`, async ({ page, baseURL }) => {
  const toGoogle: string[] = [];
  await page.route(GOOGLE, (r) => {
    toGoogle.push(r.request().url());
    return r.abort();
  });
  await page.route('https://shengchangmd.com/**', async (r) => {
    const local = new URL(new URL(r.request().url()).pathname, baseURL).href;
    return r.fulfill({ response: await page.request.fetch(local) });
  });
  await page.goto('https://shengchangmd.com/');
  if (id) await expect.poll(() => toGoogle.some((u) => u.includes(`gtag/js?id=${id}`))).toBe(true);
  else expect(toGoogle).toEqual([]);
});

test('privacy page matches what the site does', async ({ page }) => {
  await page.goto('/privacy/');
  if (id) {
    await expect(page.locator('[data-analytics-disclosure]')).toHaveText('This website uses Google Analytics');
    await expect(page.locator('main')).not.toContainText('does not use cookies or analytics');
  } else {
    await expect(page.locator('main')).toContainText('does not use cookies or analytics');
  }
});

test('the unlisted schedule page loads no analytics', async ({ page }) => {
  await page.goto('/schedule-7q2m4x/');
  expect(await page.content()).not.toContain('googletagmanager');
});
