import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { translations } from '../../src/i18n/locales';

// The Arcadia Public Library granted permission for these three photographs
// from its Arcadia History Collection on condition that they are attributed to
// the library (owner, relayed 2026-11-30). The library's watermark is burned
// into the images, but it is not a credit a reader can be expected to read, so
// every page that shows one of these files must also render the credit line.
//
// A new page that reuses one of these files is covered automatically: the test
// scans every page for the filenames rather than listing pages.
const ARCADIA_ARCHIVE_PHOTOS = [
  'library-groundbreaking.jpg',
  'city-council-chambers-1.jpg',
  'city-council-chambers-2.jpg',
];

const PAGES_DIR = join(__dirname, '../../src/pages');

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.astro') ? [join(dir, e.name)] : [],
  );
}

describe('Arcadia History Collection photos are credited to the library', () => {
  const usages = walk(PAGES_DIR).flatMap((file) =>
    readFileSync(file, 'utf8')
      .split('\n')
      .filter((line) => ARCADIA_ARCHIVE_PHOTOS.some((name) => line.includes(name)))
      .map((line) => ({ file, line })),
  );

  it('the archive photos are still in use somewhere (otherwise this test guards nothing)', () => {
    expect(usages.length).toBeGreaterThan(0);
  });

  it.each(usages.map((u) => [u.file.replace(PAGES_DIR, 'src/pages'), u.line.trim()]))(
    '%s passes the library credit: %s',
    (_file, line) => {
      expect(line).toContain("'gallery.arcadiaCredit'");
    },
  );

  it('the credit text names the library in all three locales', () => {
    expect(translations.en.gallery.arcadiaCredit).toContain('Arcadia Public Library');
    expect(translations['zh-hant'].gallery.arcadiaCredit).toContain('公共圖書館');
    expect(translations['zh-hans'].gallery.arcadiaCredit).toContain('公共图书馆');
  });

  it('PhotoGallery renders the credit, both inline and in the lightbox', () => {
    const src = readFileSync(join(__dirname, '../../src/components/PhotoGallery.astro'), 'utf8');
    expect(src).toMatch(/photo\.credit/);
    expect(src).toMatch(/data-credit/);
  });
});
