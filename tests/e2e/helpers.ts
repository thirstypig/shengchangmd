import type { Locator, Page } from '@playwright/test';

export const LOCALES = ['en', 'zh-hant', 'zh-hans'] as const;
export type Locale = (typeof LOCALES)[number];

/** URL prefix for a locale, as Astro builds it (`prefixDefaultLocale: false`). */
export const prefix = (locale: Locale) => (locale === 'en' ? '' : `/${locale}`);

/** `<html lang>` as BaseLayout emits it. */
export const htmlLang: Record<Locale, string> = { en: 'en-US', 'zh-hant': 'zh-Hant', 'zh-hans': 'zh-Hans' };

/** `/zh-hant/hours/` -> `/hours/`, `/` -> `/`. */
export function stripLocale(path: string): string {
  const m = path.match(/^\/(zh-hant|zh-hans)(\/.*)$/);
  return m ? m[2] : path;
}

export function localeOf(path: string): Locale {
  if (path.startsWith('/zh-hant/')) return 'zh-hant';
  if (path.startsWith('/zh-hans/')) return 'zh-hans';
  return 'en';
}

/**
 * Pin the theme the way a returning visitor's stored choice does: the inline
 * script in BaseLayout reads localStorage before first paint.
 */
export async function setTheme(page: Page, theme: 'light' | 'dark') {
  await page.addInitScript((t) => {
    try {
      localStorage.setItem('theme', t);
    } catch {
      /* ignore */
    }
  }, theme);
}

/**
 * Turn transitions off, so a computed style read right after :hover is the
 * hovered value and not a transition's start value (minmeychang's
 * playwright-e2e-traps, trap 6). Changes timing only, never a resting or
 * hovered color.
 */
export async function freezeTransitions(page: Page) {
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
}

export interface ContrastResult {
  ratio: number;
  fg: string;
  bg: string[];
}

/**
 * WCAG contrast of an element's text against what is actually behind it.
 *
 * Reads the computed `color`, then walks up the ancestors until a background
 * is non-transparent. A semi-transparent background is composited over the
 * next one found; a gradient background counts every color stop and the
 * WORST ratio is reported, because text can sit over any part of it. Every
 * CSS color (hex, rgb, oklch, color-mix...) is normalized through a canvas, so
 * Tailwind v4's oklch values resolve the same way hex tokens do.
 */
export async function contrastOf(locator: Locator): Promise<ContrastResult> {
  return locator.evaluate((el) => {
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    const toRgba = (css: string): [number, number, number, number] => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = '#000';
      ctx.fillStyle = css;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = (top: number[], under: number[]) => {
      const a = top[3];
      return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1);
    };
    const lum = (c: number[]) => {
      const [r, g, b] = c.slice(0, 3).map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a: number[], b: number[]) => {
      const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (l1 + 0.05) / (l2 + 0.05);
    };
    // Gradient stops: each rgb()/rgba()/oklch()/oklab()/color()/hex token.
    const stops = (img: string) =>
      img.match(/(?:rgba?|oklch|oklab|lab|lch|hsla?|color)\([^()]*\)|#[0-9a-f]{3,8}\b/gi) ?? [];

    // Collect backgrounds from the element outward until one is opaque.
    const layers: number[][][] = [];
    for (let node: Element | null = el; node; node = node.parentElement) {
      const cs = getComputedStyle(node);
      const img = cs.backgroundImage;
      if (img && img !== 'none' && /gradient/.test(img)) {
        const cols = stops(img).map(toRgba);
        if (cols.length) {
          layers.push(cols);
          if (cols.every((c) => c[3] === 1)) break;
        }
      }
      const bg = toRgba(cs.backgroundColor);
      if (bg[3] > 0) {
        layers.push([bg]);
        if (bg[3] === 1) break;
      }
    }
    // Canvas white as the last resort, as a browser paints it.
    layers.push([[255, 255, 255, 1]]);
    // Composite from the back: every combination of stops.
    let behind: number[][] = layers[layers.length - 1];
    for (let i = layers.length - 2; i >= 0; i--) {
      behind = layers[i].flatMap((top) => behind.map((under) => over(top, under)));
    }
    const fg = toRgba(getComputedStyle(el).color);
    const ratios = behind.map((b) => ratio(over(fg, b), b));
    const fmt = (c: number[]) => `rgb(${c.slice(0, 3).map(Math.round).join(', ')})`;
    return { ratio: Math.min(...ratios), fg: fmt(fg), bg: behind.map(fmt) };
  });
}

/** Resolve a custom property on <html> to `rgb(r, g, b)` at runtime. */
export async function resolveToken(page: Page, name: string): Promise<string> {
  return page.evaluate((n) => {
    const probe = document.createElement('div');
    probe.style.color = `var(${n})`;
    document.body.appendChild(probe);
    const c = getComputedStyle(probe).color;
    probe.remove();
    return c;
  }, name);
}
