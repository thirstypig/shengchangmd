import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  GA4_PLACEHOLDER,
  GA4_MEASUREMENT_ID,
  measurementIdOrNull,
  gtagScriptSrc,
} from '@data/analytics';

// GA4 (James, 2026-12-23).
describe('GA4 measurement ID', () => {
  it('is the shengchangmd.com property', () => {
    expect(GA4_MEASUREMENT_ID).toBe('G-32Z532MWQ0');
  });

  it('the placeholder or a malformed ID turns the tag off', () => {
    for (const bad of [GA4_PLACEHOLDER, '', 'UA-12345-1', 'GTM-ABC123', 'g-32z532mwq0']) {
      expect(measurementIdOrNull(bad)).toBeNull();
    }
  });

  it('loads gtag.js for exactly that ID', () => {
    expect(gtagScriptSrc('G-32Z532MWQ0')).toBe(
      'https://www.googletagmanager.com/gtag/js?id=G-32Z532MWQ0',
    );
  });

  it('the unlisted schedule page never imports the shared layout, so it never loads the tag', () => {
    const src = readFileSync('src/pages/schedule-7q2m4x.astro', 'utf8');
    expect(src).not.toMatch(/^import .*(BaseLayout|Analytics)/m);
  });
});
