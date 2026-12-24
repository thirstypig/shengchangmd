// Google Analytics 4 (James, 2026-12-23). Measurement ID from the property's
// web stream (Admin → Data streams). Not a secret: every page carries it in
// plain HTML. Set it to GA4_PLACEHOLDER to switch the tag off; the privacy page
// switches its wording with it (src/pages/privacy.astro).
//
// The tag goes in BaseLayout only. Pages that skip BaseLayout (the unlisted
// schedule page) never load it.

export const GA4_PLACEHOLDER = 'G-XXXXXXXXXX';

export const GA4_MEASUREMENT_ID: string = 'G-32Z532MWQ0';

/** The ID if it is a real GA4 Measurement ID, otherwise null (tag off). */
export function measurementIdOrNull(id: string): string | null {
  if (id === GA4_PLACEHOLDER) return null;
  return /^G-[A-Z0-9]{6,12}$/.test(id) ? id : null;
}

/** Only these hosts report to GA, so local dev, `astro preview` and the CI
 *  browser tests never send visits to the real property. */
export const PRODUCTION_HOSTS = ['shengchangmd.com', 'www.shengchangmd.com'];

export function gtagScriptSrc(id: string): string {
  return `https://www.googletagmanager.com/gtag/js?id=${id}`;
}

export const analyticsId = measurementIdOrNull(GA4_MEASUREMENT_ID);

if (analyticsId === null && GA4_MEASUREMENT_ID !== GA4_PLACEHOLDER) {
  // A typo here would otherwise switch analytics off with no sign anywhere.
  console.warn(`[analytics] "${GA4_MEASUREMENT_ID}" is not a GA4 Measurement ID; the tag is off.`);
}
