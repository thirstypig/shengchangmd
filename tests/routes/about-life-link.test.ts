import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { translations } from '../../src/i18n/locales';
import { filesUnder } from '../helpers/source-files';

/**
 * Dr. Chang's civic history, recognition photos, videos and family gallery
 * moved to his own site, life.shengchangmd.com (repo thirstypig/sheng-chang-life),
 * on 2026-11-30. The practice site's About pages keep a short civic paragraph
 * and link out.
 *
 * The life site has English at / and Traditional Chinese at /zh-hant/, and NO
 * Simplified pages, so the zh-hans About page links to the Traditional pages
 * and its link text has to say so.
 *
 * The key is `aboutPage.lifeLink`, not `about.lifeLink`: `about` is already a
 * flat string in locales.ts (the nav label), so `about.lifeLink` could never
 * resolve and getTranslation would render the literal key.
 */

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

const ABOUT_PAGES = [
  { locale: 'en', file: 'src/pages/about.astro', href: 'https://life.shengchangmd.com/' },
  { locale: 'zh-hant', file: 'src/pages/zh-hant/about.astro', href: 'https://life.shengchangmd.com/zh-hant/' },
  { locale: 'zh-hans', file: 'src/pages/zh-hans/about.astro', href: 'https://life.shengchangmd.com/zh-hant/' },
] as const;

describe('about pages link the life site in all 3 locales', () => {
  it.each(ABOUT_PAGES)('$file links $href and reads aboutPage.lifeLink', ({ locale, file, href }) => {
    const src = read(file);
    expect(src).toContain(`href="${href}"`);
    expect(src).toContain(`getTranslation('${locale}', 'aboutPage.lifeLink')`);
  });

  it.each(ABOUT_PAGES)('$locale has a non-empty aboutPage.lifeLink', ({ locale }) => {
    const block = (translations as any)[locale].aboutPage;
    expect(typeof block?.lifeLink).toBe('string');
    expect(block.lifeLink.length).toBeGreaterThan(0);
  });

  it('the zh-hans page does not link a Simplified path the life site does not have', () => {
    expect(read('src/pages/zh-hans/about.astro')).not.toContain('life.shengchangmd.com/zh-hans');
  });
});

describe('zh-hans life link is labeled 繁體中文', () => {
  it('the zh-hans value says 繁体中文, because the link leads to Traditional pages', () => {
    expect((translations as any)['zh-hans'].aboutPage?.lifeLink).toContain('繁体中文');
  });
});

describe('no page references /images/recognition/ or /images/gallery/', () => {
  const files = filesUnder(join(ROOT, 'src'), () => true);

  it('scans a non-trivial number of source files', () => {
    expect(files.length).toBeGreaterThan(20);
  });

  it('no file under src/ references the moved photo directories', () => {
    const offenders = files.filter((f) => {
      const text = readFileSync(f, 'utf8');
      return text.includes('/images/recognition/') || text.includes('/images/gallery/');
    });
    expect(offenders.map((f) => f.replace(ROOT, ''))).toEqual([]);
  });
});
