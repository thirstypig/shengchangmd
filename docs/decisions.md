# Architecture decisions

One line per decision, newest at the bottom. Read this before changing
architecture, and add a line for each new decision. Longer reasoning belongs in
`docs/solutions/`; link to it from here.

- 2026-07-28: Astro 5 static site deployed to GitHub Pages; no server, no database, no runtime API. Every page is built ahead of time.
- (existing, date not recorded): Locale-forked pages: each page exists as a separate file under `src/pages/`, `src/pages/zh-hant/` and `src/pages/zh-hans/`, rather than one dynamic route per page. The original rationale is not recorded here.
- 2026-08-05: Practice facts live once, in `src/data/practice.ts`; other places derive from it. `tests/data/source-integrity.test.ts` enforces it. See `docs/solutions/logic-errors/duplicated-facts-and-partial-fix-propagation.md`.
- 2026-08-05: Tailwind v4 wired through `@tailwindcss/vite`; `postbuild` runs `scripts/verify-css.mjs` so a build with no compiled CSS fails. See `docs/solutions/integration-issues/tailwind-v4-astro-silently-uncompiled.md`.
- 2026-08-10: All user-facing strings live in `src/i18n/locales.ts`, read with `getTranslation()`. Shared components carry no Chinese and no literal labels.
- 2026-08-19: Brand color split into an inverting text token (`--brand`) and a non-inverting fill token (`--brand-fill`). See `docs/solutions/ui-bugs/raster-logo-cannot-serve-two-themes.md`.
- 2026-08-27: Photo lightbox is a hand-written component (`PhotoGallery.astro`), keeping the site free of npm UI packages.
- 2026-11-30: Vibe Coding Playbook adopted. Its "each feature in its own folder" rule is adapted for Astro's file router: route files stay in `src/pages/` and stay thin, and feature logic goes in `src/features/<name>/` or in components and data modules. No route file is ever moved to satisfy a module rule. Facts and translations stay in their single shared homes (`practice.ts`, `locales.ts`), never in a feature folder.
- 2026-11-30: "Logging" for this site means build-time verification output and test failures. There is no server to log to, and no client error reporter has been added.
- 2026-12-23: Google Analytics 4, with Google signals on (Jimmy's call). `src/components/Analytics.astro` in BaseLayout; ID in `src/data/analytics.ts` (G-32Z532MWQ0). The snippet loads gtag.js only when the page is served from shengchangmd.com, so local dev, `astro preview` and CI never report to the property; loading it in the browser tests also made a WebKit color check catch a transition mid-way. `src/pages/privacy.astro` switches its analytics section with the ID, so it never promises "no analytics" while the tag is on, or the reverse. The site has no forms; any future appointment or intake form must stay analytics-free. Pinned by `tests/data/analytics.test.ts` and `tests/e2e/analytics.spec.ts`.
