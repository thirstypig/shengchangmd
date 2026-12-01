import { test, expect } from '@playwright/test';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LOCALES, htmlLang, localeOf, prefix, stripLocale, type Locale } from './helpers';

/*
  Flow 3: the language switcher. LanguageSwitcher.astro once built its links
  by string substitution and offered 繁體/简体 on English-only pages; all four
  links 404'd in production while the hreflang tags were correct.

  Pages are enumerated from dist/, not from a hand list, so a new page is
  covered without anyone remembering it. A page with no switcher is skipped
  generically (the unlisted pages render none), and nothing here names them.
*/

const DIST = fileURLToPath(new URL('../../dist', import.meta.url));

function builtPages(): string[] {
  if (!existsSync(DIST)) return [];
  const walk = (d: string): string[] =>
    readdirSync(d).flatMap((e) => {
      const full = join(d, e);
      return statSync(full).isDirectory() ? walk(full) : [full];
    });
  return walk(DIST)
    .filter((f) => f.endsWith(`${sep}index.html`))
    .map((f) => '/' + relative(DIST, f).split(sep).join('/').replace(/index\.html$/, ''));
}

const pages = builtPages();

// 44 pages built on 2026-11-30, 43 of them index.html, 41 with a switcher. A
// floor well under that keeps the test from passing on an empty or broken dist/.
const MIN_PAGES = 35;
const MIN_LINKS = 60;

test('every switcher link lands on the equivalent page in the other locale', async ({ page, request }) => {
  test.setTimeout(180_000);
  expect(pages.length, `index.html pages in dist/ (build first)`).toBeGreaterThanOrEqual(MIN_PAGES);

  const status = new Map<string, { code: number; lang: string | null; canonical: string | null }>();
  const fetchTarget = async (path: string) => {
    if (!status.has(path)) {
      const res = await request.get(path);
      const html = res.ok() ? await res.text() : '';
      status.set(path, {
        code: res.status(),
        lang: html.match(/<html[^>]*\blang="([^"]+)"/)?.[1] ?? null,
        canonical: html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? null,
      });
    }
    return status.get(path)!;
  };

  let withSwitcher = 0;
  let linksChecked = 0;
  const failures: string[] = [];

  for (const path of pages) {
    await page.goto(path);
    const switcher = page.locator('nav.language-switcher');
    if ((await switcher.count()) === 0) continue;
    withSwitcher++;

    const here = localeOf(path);
    const links = await switcher.first().locator('a[href]').evaluateAll((as) =>
      as.map((a) => ({ href: a.getAttribute('href')!, lang: a.getAttribute('lang') as string, current: a.getAttribute('aria-current') === 'page' })),
    );
    // The current locale is always a live link; at least one other should be too
    // unless the page is English-only, in which case the others are disabled spans.
    const current = links.filter((l) => l.current);
    if (current.length !== 1 || current[0].lang !== here) failures.push(`${path}: current-locale link wrong ${JSON.stringify(current)}`);

    for (const link of links) {
      const target = link.lang as Locale;
      if (!LOCALES.includes(target)) {
        failures.push(`${path}: unknown lang ${link.lang}`);
        continue;
      }
      const expected = prefix(target) + stripLocale(path);
      if (link.href !== expected) failures.push(`${path} -> ${target}: href ${link.href}, expected ${expected}`);
      const t = await fetchTarget(link.href);
      if (t.code !== 200) failures.push(`${path} -> ${link.href}: HTTP ${t.code}`);
      else {
        if (t.lang !== htmlLang[target]) failures.push(`${path} -> ${link.href}: lang ${t.lang}, expected ${htmlLang[target]}`);
        if (t.canonical && new URL(t.canonical).pathname !== link.href)
          failures.push(`${path} -> ${link.href}: canonical ${t.canonical}`);
      }
      linksChecked++;
    }

    // A disabled entry must be one the page genuinely lacks: if the other-locale
    // page was built, offering it as unavailable hides a real page.
    const disabled = await switcher.first().locator('[aria-disabled="true"]').evaluateAll((s) => s.map((e) => e.getAttribute('lang')!));
    for (const lang of disabled) {
      const twin = prefix(lang as Locale) + stripLocale(path);
      if (pages.includes(twin)) failures.push(`${path}: ${lang} shown unavailable but ${twin} was built`);
    }
  }

  expect(failures, failures.join('\n')).toEqual([]);
  expect(withSwitcher, 'pages with a language switcher').toBeGreaterThanOrEqual(MIN_PAGES);
  expect(linksChecked, 'switcher links followed').toBeGreaterThanOrEqual(MIN_LINKS);
});

test('clicking the switcher from home round-trips en -> zh-hant -> zh-hans -> en', async ({ page }) => {
  await page.goto('/');
  for (const target of ['zh-hant', 'zh-hans', 'en'] as const) {
    await page.locator(`nav.language-switcher a[lang="${target}"]`).first().click();
    await expect(page.locator('html')).toHaveAttribute('lang', htmlLang[target]);
    expect(new URL(page.url()).pathname).toBe(`${prefix(target)}/`);
  }
});
