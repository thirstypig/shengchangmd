import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Every internal link the built site emits must point at a path the build
 * actually produced.
 *
 * This is the guard `src/components/LanguageSwitcher.astro` was missing: it
 * built each locale's URL by string substitution on the current path, with
 * no check that a translated version of the page exists. On /privacy/ and
 * /accessibility/ — English-only pages — it offered 繁體/简体 links to
 * /zh-hant/privacy/ and /zh-hans/privacy/ (and the accessibility
 * equivalents), all four of which 404 on the live site.
 *
 * `scripts/verify-build.mjs` sounds like it should have caught this, and
 * does not: it only reads `<img src>`, `<script src>` and `<link href>` out
 * of the built HTML, never `<a href>`. This test reads every `<a href="/...">`
 * in dist/ and checks the target was actually built.
 *
 * Requires a build first: `ALLOW_INDEXING=true npm run build`. Unlike the
 * other tests in this directory, this one cannot be a source-level check —
 * "does this page exist in this locale" is exactly the filesystem fact the
 * defect got wrong, so the assertion has to run against the real output.
 */

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const DIST = join(ROOT, 'dist');

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    return statSync(full).isDirectory() ? htmlFiles(full) : full.endsWith('.html') ? [full] : [];
  });
}

/** Does `dist/` contain a page that would be served at this root-relative path? */
function pathExistsInDist(path: string): boolean {
  // Strip query/hash; both are irrelevant to which file gets served.
  const clean = path.split(/[?#]/)[0];
  const rel = clean.replace(/^\/+/, '');
  if (rel === '') return existsSync(join(DIST, 'index.html'));
  const candidates = [
    join(DIST, rel), // an asset served at its literal path
    join(DIST, rel, 'index.html'), // a route directory ('/privacy/' -> privacy/index.html)
    join(DIST, `${rel}.html`), // a route file without trailing slash
  ];
  return candidates.some((c) => existsSync(c));
}

describe('internal links point at pages the build actually produced', () => {
  if (!existsSync(DIST)) {
    // The deploy workflow's post-build step sets REQUIRE_DIST, so there a
    // missing dist/ is a failure, not a skip. Without it this file skipped on
    // every deploy from 2026-09-23 to 2026-10-15: `npm test` runs before the
    // build, so the check passed without ever running (todo 013).
    if (process.env.REQUIRE_DIST) {
      it('dist/ must exist when REQUIRE_DIST is set', () => {
        expect.fail('dist/ not found, but REQUIRE_DIST is set: this step must run after `npm run build`');
      });
      return;
    }
    it.skip('dist/ not found — run `ALLOW_INDEXING=true npm run build` first', () => {});
    return;
  }

  const pages = htmlFiles(DIST);
  const hrefPattern = /<a\b[^>]*\shref="([^"]+)"/g;

  it('found at least one built page to scan', () => {
    expect(pages.length).toBeGreaterThan(0);
  });

  it('every internal <a href="/..."> resolves to a built path', () => {
    const broken: string[] = [];
    for (const page of pages) {
      const html = readFileSync(page, 'utf8');
      for (const match of html.matchAll(hrefPattern)) {
        const href = match[1];
        // Internal, root-relative links only. External links, mailto:, tel:,
        // and hash-only anchors are out of scope for "did the build produce
        // this page".
        if (!href.startsWith('/')) continue;
        if (!pathExistsInDist(href)) {
          broken.push(`${page.replace(DIST, 'dist')} -> ${href}`);
        }
      }
    }
    expect(broken, `broken internal links:\n${broken.join('\n')}`).toEqual([]);
  });

  // GitHub Pages serves a route directory only at its slashed URL: `/about`
  // answers 301 -> `/about/`. Every nav and footer link was slashless until
  // 2026-12-05 (`src/i18n/nav.ts`), so each internal link Googlebot followed
  // from the one page it had indexed cost a redirect hop, while the sitemap
  // and canonicals all name the slashed form. The existence check above
  // cannot see this: `about/index.html` exists either way.
  it('every internal link to a page directory ends with a slash (no 301 hop)', () => {
    const redirecting: string[] = [];
    for (const page of pages) {
      const html = readFileSync(page, 'utf8');
      for (const match of html.matchAll(hrefPattern)) {
        const href = match[1];
        if (!href.startsWith('/')) continue;
        const clean = href.split(/[?#]/)[0];
        if (clean === '/' || clean.endsWith('/')) continue;
        const rel = clean.replace(/^\/+/, '');
        // An asset or file served at its literal path is fine without a slash.
        if (existsSync(join(DIST, rel)) && !statSync(join(DIST, rel)).isDirectory()) continue;
        if (existsSync(join(DIST, rel, 'index.html'))) {
          redirecting.push(`${page.replace(DIST, 'dist')} -> ${href}`);
        }
      }
    }
    const unique = [...new Set(redirecting.map((r) => r.split(' -> ')[1]))].sort();
    expect(unique, `internal links missing a trailing slash (each is a 301):\n${unique.join('\n')}`).toEqual([]);
  });
});
