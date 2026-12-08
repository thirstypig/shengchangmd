# Setup plan (Vibe Coding Playbook, 2026-11-30)

Plans only, except where marked. Each item needs the owner's go-ahead.

**Status, 2026-12-07:** §1 is done (PR #104, merged 2026-11-30): 41 Playwright
specs in Chromium and WebKit, gating deploys. Flow 5 was replaced by a mobile-layout
flow, because the About page lightbox moved to life.shengchangmd.com. In §2, the
photo gallery row and step 4 are void for the same reason: the gallery, the
recognition strip and `PhotoGallery.astro` left this repo on 2026-11-30.

## 1. Testing plan (DONE, PR #104)

**What exists today:** 16 vitest files (about 290 tests) under `tests/`, plus
`npx tsc --noEmit` and the postbuild checks `scripts/verify-css.mjs` and
`scripts/verify-build.mjs`. All of them read source or built HTML. None of them
loads a page in a browser, so none can see a computed color, a hover state, a
lightbox or a menu. The CLAUDE.md history above shows that this blind spot is
where the worst defects lived (the pink hero, the hover-invisible phone number,
the EXIF-rotated plaques).

**Tools to install:**

- `@playwright/test` as a dev dependency, with Chromium only to start.
- Run it against `astro preview` (the built `dist/`), not `astro dev`, so it
  sees what GitHub Pages serves.
- Add it as a post-build step in `deploy.yml`, next to the existing
  "Build-output tests" step, so it runs on every deploy.

**First flows to cover, in priority order:**

1. **Call the practice.** On the home page in all three locales, the phone link
   and the sticky call bar are present, have a `tel:` href built from
   `practice.ts`, and are legible at rest and on hover in both light and dark
   themes (computed contrast, not a screenshot).
2. **Find hours and the address.** `/hours/` and `/location/` (and their
   Chinese twins) show the hours and address from `practice.ts`, and the
   directions link opens a map URL derived from the address.
3. **Switch language.** The language switcher on every page lands on a page
   that exists (no 404) and stays on the equivalent page.
4. **Theme toggle.** The toggle switches themes and persists across a reload,
   and the hero keeps its `--brand-fill` surface in dark mode (not a pale pink).
5. **Recognition photo lightbox.** On the About page, opening a photo, moving to
   next and previous with the keyboard, and closing with Escape all work, and
   focus returns to the thumbnail.

**What could go wrong:** Playwright browsers add CI time and a large download;
pin the version. Tests that assert pixel screenshots will flake on font
rendering; assert computed styles and DOM state instead.

## 2. Module isolation plan

**Constraint:** Astro routes by file path. Every file under `src/pages/` stays
exactly where it is. This plan extracts logic out of route files; it never
moves a route file.

**How the current code maps to features:**

| Feature | Route files (stay put) | Logic that already lives outside routes |
|---|---|---|
| Practice facts | all pages | `src/data/practice.ts` (shared, single source) |
| Translations | all pages | `src/i18n/locales.ts`, `src/i18n/alternates.ts` (shared) |
| I-693 exam | `immigration-medical-exam.astro` x3 | `src/data/immigrationExam.ts`, `ExamFacts.astro`, `WhatToBring.astro` |
| Articles | `articles/*.astro` x3 | `src/data/articles.ts`, `ArticleByline.astro`, `ArticleSources.astro` |
| ~~Photo gallery~~ | moved to life.shengchangmd.com, 2026-11-30 | — |
| Editorial schedule | `schedule-7q2m4x.astro` | `src/data/schedule.enc.json`, `scripts/encrypt-schedule.mjs` |
| Insurance coverage | `insurance.astro` x3 | inline in each route file |
| Services | `services.astro` x3 | `ServiceCard.astro`, `ServiceIllustration.astro` |

**Migration order, lowest risk first:**

1. **Editorial schedule** into `src/features/schedule/` (one route, one locale,
   no public facts). Lowest risk.
2. **Articles** into `src/features/articles/` (registry, byline, sources, plus
   an `index.ts`). Its tests already pin the registry.
3. **I-693 exam** into `src/features/immigration-exam/`. Keep `WhatToBring`
   shared with articles through its public `index.ts`.
4. ~~**Photo gallery**~~: void; the gallery moved to life.shengchangmd.com on
   2026-11-30.
5. **Insurance coverage**: move the coverage list markup into one component
   read by all three route files. Highest risk, because the load-bearing
   "office confirms your specific plan" qualifier must survive unchanged in all
   three locales.

`practice.ts` and `locales.ts` do not move. They are deliberately shared, and
CLAUDE.md forbids a second copy of either.

**What could break:**

- Tests that hard-code paths (`source-integrity`, `gallery-unlisted`,
  `articles`, `css-referenced-assets`, `taiwan-register`'s corpus) silently stop
  seeing moved files. Update each test's path in the same commit, and prove it
  still fails by planting a defect.
- `verify-build.mjs` checks keyed on component output (`data-article-byline`,
  `data-unreviewed`) must keep matching.
- Rendered HTML must stay byte-identical; diff `dist/` before and after each
  step.

## 3. Logging plan

**Honest baseline:** this is a static site on GitHub Pages. There is no server,
no API and no database, so there is no runtime log to write to, and none should
be invented.

**What logging means here:**

- **Build time (exists):** `verify-css.mjs` and `verify-build.mjs` print what
  they checked and fail the deploy on a contradiction. New features that add a
  build-time invariant should add a check there, with a one-line summary of what
  was checked.
- **CI (exists):** GitHub Actions keeps the log of every deploy.
- **Indexing (exists, manual):** Google Search Console is the only record of
  what Google actually indexed. Recheck is tracked in `todos/010`.
- **Client errors (not added, optional):** the only client-side scripts are the
  theme toggle, font-size control, mobile nav, the photo lightboxes and schedule decryption.
  If client error reporting is wanted, the smallest option is a `window.onerror`
  handler posting to a free endpoint. It is a third party receiving data from
  patients' browsers, so it needs the owner's decision and a privacy-page update
  in all three locales first. Recommendation: do not add it.
