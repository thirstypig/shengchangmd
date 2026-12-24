# STATUS — shengchangmd

**Last updated:** 2026-12-23

## One-line description
Trilingual (English, Traditional Chinese, Simplified Chinese) static website for the family medicine practice of Sheng Chang, M.D., in San Gabriel, CA.

## Scope / positioning
- Real practice site; facts come only from `src/data/practice.ts`.
- Owner priority (todo 010): immigration medical exams (Form I-693) first, new patients of any kind second.

## Stack & hosting
- Astro 5, Tailwind CSS 4, TypeScript, Vitest, Playwright (Chromium + WebKit); `@astrojs/sitemap`.
- GitHub Pages via `.github/workflows/deploy.yml` on push to `main`; `.github/workflows/ci.yml` runs the same checks on pull requests.
- Custom domain via `CNAME`. No analytics on the site.

## URLs
- Live: https://shengchangmd.com
- Repo: https://github.com/thirstypig/shengchangmd

## Shipped (last 60 days)
- 2026-12-23: Google Analytics 4 (G-32Z532MWQ0) on every page built on BaseLayout, in all three locales. It loads only on shengchangmd.com itself, so previews and the CI browser tests never report to it. The privacy page now describes it (cookies, no stored IP addresses, Google signals on, how to opt out) and switches back to the "no analytics" wording if the ID is removed. The unlisted schedule page carries no analytics.
- 2026-12-08: the location page's "View Full Hours" / 查看完整門診時間 link is an outline instead of a third filled red button, so the call and directions read as the main actions.
- 2026-12-08: fixed phones scrolling sideways when the A+ text control is at 125% or 150% (six pages, up to 83px: hero headings, the About certification cards, services call buttons, the contact email). The home hero's call button is now filled, matching the header's.
- 2026-12-08: the office hours range (上午9:00 – 下午1:00 / 9:00 AM – 1:00 PM) no longer breaks at the dash on phones, in all three languages; on the location page the label sits above the hours below 480px.
- 2026-12-07: fixed the desktop header breaking at larger text: with A+ at 125% or 150% the page scrolled sideways (157–387px at 1280) since the one-row header (#109) shipped earlier the same day. The header now wraps to two rows at large text and stays one row at normal size.
- 2026-12-07: header controls (text size, theme, language) are 44x44 on phones, tablets and up to 1279px, up from 32/40px, for older patients; the 1280+ desktop row keeps the compact size because it has no room. On 320px phones the theme toggle takes a second line.
- 2026-12-07: the header's Call Now is a filled button showing (626) 573-0055 from tablet width up (was an outline reading "Call Now"), all three languages, both themes; phones keep the sticky call bar.
- 2026-12-07: office hours no longer break mid-time on narrow screens. A new browser test found 17 splits across all three languages (下 / 午1:00 in Chinese, 1:00 / PM in English) on location, contact, insurance, services and the I-693 page; all fixed.
- 2026-12-07: The header is one row on desktop. From 1280px: name, nav links, text size / language / theme, and the call button. From 1024px to 1279px the same row with the links in the menu (the English row needs about 1,090px; that band has 976px). Below 1024px, unchanged: the tools strip above the name row. Fixes a pre-existing sideways overflow of the English nav at 768–1023px (164px at 768), and the menu panel now opens below the header instead of at a fixed 60px that covered part of it.
- 2026-12-07: Every `tel:` link now carries the +1 country code. 17 links on 11 pages (insurance, new-patients, location, accessibility, privacy, in each locale) were built inline without it, so they could fail for callers dialing from abroad; all 27 now read the derived `practice.phoneHref`, and a test fails on any `tel:` outside `practice.ts`. The Chinese location pages keep the English address (mail and GPS need it) under a one-line Chinese note saying so. README's stale "Chinese locales are noindex" line corrected.
- Internal links end with a slash (2026-12-05): the nav and footer linked `/about`, `/services`, `/location`, `/contact`, `/insurance` and `/new-patients` (18 links across three locales), and GitHub Pages answered each with a 301 to the slashed URL. Now slashed at the source (`src/i18n/nav.ts`); a build-output test fails on any internal link that redirects.
- Branch protection (2026-12-01): `main` is protected by a GitHub ruleset: a pull request with a green `check` is required, force-pushes and deletion are blocked, and no one can bypass it, admins included.
- Browser tests (2026-11-30): first Playwright suite, 82 tests (41 each in Chromium and WebKit) covering calling the practice (tel: links and contrast at rest and hover, both themes), hours and address, the language switcher on every built page, the theme toggle and `--brand-fill` surfaces, and phone-width layout. Runs in deploy and in a new pull-request CI workflow. Its first run found two production defects, both fixed in the same PR: the sticky call bar's label was 3.06:1 in dark mode, and the English header overflowed by 11px at 320px.
- About pages slimmed (2026-11-30): Dr. Chang's civic history, the 22 recognition photos, the two gala videos and the 83-photo family gallery moved to his own site, https://life.shengchangmd.com (repo thirstypig/sheng-chang-life). The About pages keep the professional background, credentials, a short council/mayor paragraph and a link out in all three locales; `/family-photos-2026/` is now a noindex stub linking to the life site.
- I-693 exams now stated as available for children too, the one exception to the under-18 limit; ABFM most recent certification corrected 2026 → 2020 (both per Dr. Chang, 2026-11-12).
- Form I-693 page in three locales with FAQ and JSON-LD (PR #67, 2026-09-22).
- Articles section: index, method page, two sourced I-693 articles, AI-drafting disclosure.
- Chinese pages set indexable (2026-09-22); Chinese SEO titles/descriptions and Chinese-name header wordmark.
- Encrypted, unlisted editorial schedule with twelve drafts.
- Google Search Console verified (2026-09-23); Bing Webmaster Tools imported.
- Privacy fixes: stripped GPS/EXIF/IPTC/XMP metadata from all published images; real `/privacy/` and `/accessibility/` content.
- Nav trimmed to five links; footer expanded to a full site map.
- About page: 2026 Lifetime Achievement Award and two 2026 gala videos (moved to life.shengchangmd.com 2026-11-30).
- Trilingual 404 page; clickable new-patients badge; home hero rewritten as a direct answer.
- Structured-data vocabulary fixes.
- CI runs build-output tests after the build (todo 013).

## In progress
- SEO/GEO strategy (todo 010): remaining workstreams (C direct-answer/consistency, D city pages, E Chinese channels) not all shipped or declined.
- Multilingual blog (todo 011): acceptance criteria still open.

## Open bugs / known issues
- Open question for Dr. Chang: is there a minimum age for children's I-693 exams? None is published.
- Values in `src/data/practice.ts` unchanged since the initial scaffold (NPI, school, 1967, ABFM 1978) should each be checked against an owner confirmation; the scaffold's ABFM "2026" turned out to be invented (fixed 2026-11-12).
- Google index: the Pages report still shows only the home page indexed (read 2026-12-05; the report lags). Crawl Stats, read 2026-12-07, shows why: in 90 days Googlebot fetched the home page alone (9/23 and 10/9) and no other page, so every other URL was "unknown to Google". The 10-16 sitemap resubmit and indexing requests produced no crawl. The 2026-12-05 repeat did: that morning Google fetched all seven requested pages (about, contact, immigration-medical-exam, location, new-patients, articles; all 200 OK), and that evening it found both articles by following links. Host healthy, ~89 ms responses. Child `sitemap-0.xml` still reads "Couldn't fetch" although the live file is valid. Crawled is not indexed: recheck around 2026-12-19 whether those pages are now indexed. Do not resubmit or re-request a third time. If they were crawled but not indexed, the next lever is outside links (Google Business Profile website field, owner), not more submissions.
- Playwright flake (found 2026-12-07): locally, under the full suite, 1–3 navigations a run fail with `net::ERR_ABORTED` against `astro preview`, different tests each time, never when a spec runs alone. CI retries once, so it stays green; undiagnosed.
- Third-party listings contradict site facts (todo 009); owner handles offline.
- Two exposures remain in public git history; owner accepted the risk (todo 012).
- Still open: Chinese share card (`og-image.png`, English-only today); hero photographs missing (owner sourcing).
- Chinese copy is live but not yet read by a fluent reviewer.
- With A+ at 150% on the narrowest phones (320px), a word wider than the screen breaks mid-word (e.g. "Immigrat/ion"); nothing scrolls sideways. Automatic hyphenation would fix it but would also hyphenate headings at normal size, so it is not used.

## Next phases (in order)
1. Confirm Google indexing beyond the home page; then read Search Console performance about two weeks after.
2. Workstream D (city pages, Arcadia only) — on hold until indexing is confirmed.
3. Blog spec and first owner-reviewed post (todo 011).
4. Deferred: Spanish/Vietnamese pages (needs fluent reviewer), attorney referral page.

## Decisions changed recently
- 2026-12-23: The site counts visits with Google Analytics 4, with Google signals on. Why: Jimmy wanted analytics across all the family sites. The privacy page previously promised no cookies or analytics and was rewritten in the same change. No analytics on any future appointment or intake form.
- From 1280px the header keeps compact text-size/theme/language controls; below that they are 44x44 (owner, 2026-12-07). Why: visible nav links, 44px controls and the number button do not fit the 1,152px row in any font.
- Only the header and the home hero call buttons are filled; other call buttons stay outlined, and the location page's full-hours link became an outline (2026-12-07/08). Why: one filled style for the one primary action.
- The Chinese location pages keep the street address in English, with a short Chinese note that it is for navigation and mail (2026-12-07). Why: a translated street name would be an invented fact, and mail, GPS and ride apps need the English form.
- Branch protection on `main` has no bypass, not even for admins (2026-12-01). Why: agents act through the owner's GitHub account, so an admin bypass would let them push to `main` too. Emergency path: switch the ruleset off in Settings → Rules.
- Civic history, recognition photos, videos and family gallery moved off the practice site to life.shengchangmd.com (2026-11-30); the recognition-photo admin page spec is superseded by that repo's archive editor.
- Chinese pages switched from `noindex` to indexed (2026-09-22), ahead of the owner's review.
- Articles publish without a physician-review claim; `reviewedBy` only set after review (2026-09-22).
- I-693 fee, labs and turnaround kept unpublished (2026-09-21).
- Listings, Google Business Profile and Chinese directories moved to owner, offline (2026-09-23).
- Wikidata item and `llms.txt` declined (2026-10-16).
- Retired PORTS.md; MASTER-PORTS.md no longer published (2026-09-12).
