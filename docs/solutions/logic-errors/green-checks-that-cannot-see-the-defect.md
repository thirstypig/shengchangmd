---
title: 'Five green checks, five defects they could not see — and why each was green for a different reason'
date: 2026-08-07
category: logic-errors
problem_type: verification_scope_mismatch
component: tests/data/source-integrity.test.ts / tests/i18n/locale-coverage.test.ts / src/i18n/locales.ts / src/components/JsonLd.astro / astro.config.mjs
severity: high
symptoms:
  - 'a test written to guard a duplicated fact passes while the duplicate is still wrong'
  - 'npx tsc --noEmit and npm test are both clean and npm run build fails to load its own config'
  - 'structured data and visible page copy state different times, and the guard for one cannot see the other'
  - 'a locale key renders as its own literal key text on the live page'
  - 'a grep finds a nav component, and the component turns out to be imported by nothing'
  - 'every automated check is green and the built HTML is wrong'
stack:
  - Astro 5
  - TypeScript
  - vitest
  - Vite
time_to_diagnose: 'each one minutes once the built output was read; three of the five would have shipped if a green report had been taken at face value'
recurrence_risk: 'high — every instance here was green, and a green check is the specific thing nobody re-examines'
tags:
  - silent-failure
  - verification-bias
  - test-design
  - entangled-oracle
  - path-aliases
  - structured-data
  - i18n
---

# Five green checks, five defects they could not see

> **Category note.** The obvious category is `test-failures`, and it is wrong:
> **nothing failed.** Every check discussed here passed, on a branch whose
> `npm test` reported 63/63 and whose `npx tsc --noEmit` was clean. Filed under
> `logic-errors` because the defect in each case is a wrong belief encoded in a
> check — about what it covers, what it compares, or whether the code it
> examines runs at all. `integration-issues` is the runner-up for instance 2
> alone, and would have hidden the shared pattern.

Correcting one wrong number — the office closing time, `12:00 PM` → `1:00 PM` —
took ten commits. Three of them were fixes to the guards and instructions
written during the correction, not to the original bug.

Every defect below was live behind a green check. That is the point: a red check
gets investigated. A green one ends the conversation.

## The five

### 1. A guard entangled with the source it validates

The first version of the duplication guard extracted the digits from
`practice.hours.weekday` and flagged any file whose digits contained them:

```ts
const times = clockDigits(practice.hours.weekday).join(':');   // '9:00:1:00'
const offenders = FILES.filter((f) => /* ... */ clockDigits(code(f)).join(':').includes(times));
```

It failed on `hours.astro` and `locales.ts` when written, so it looked like a
working red-to-green test. Then `practice.ts` was corrected to `1:00 PM` — and
the stale `9:00 AM – 12:00 PM` still sitting in `hours.astro` yielded
`9:00:12:00`, which does not contain `9:00:1:00`. **The guard went green because
the copy had drifted.**

This is not a scope problem. Widening it would not have helped. The oracle read
the same mutable source it was meant to validate, so both sides moved together
and no version of that comparison could stay red. It had to be replaced with an
existence check:

```ts
// Any Latin-script clock time in src/ outside practice.ts is a defect, full
// stop. No comparison against the current value.
const offenders = FILES.filter(
  (f) => rel(f) !== DATA_FILE && /\d{1,2}:\d{2}\s*(AM|PM)/i.test(code(f)),
);
```

**A copy is harmless while it agrees and dangerous once it drifts. A guard keyed
to the current value excuses precisely the case it exists to catch.**

### 2. Three resolvers, three green lights, one broken build

`locales.ts` gained `import { practice } from '@data/practice'`. Then:

```
npx tsc --noEmit     → clean
npm test             → 63/63
ALLOW_INDEXING=true npm run build
  → [astro] Unable to load your Astro config
    Cannot find module '@data/practice' imported from src/i18n/locales.ts
```

`tsc` resolves that alias from `tsconfig.json` paths. `vitest` resolves it from
its own alias map. `astro.config.mjs:4` does `import { locales } from
'./src/i18n/locales'` **while Astro is loading its own config** — before Vite
exists, so before any alias is registered. Three resolvers, and the two that
were green never exercise the third.

Fix: a relative import in that one file, with a comment so nobody tidies it back.

**"Typecheck and tests pass" and "it builds" are sentences about different
resolvers.** Anything in `astro.config.mjs`'s import graph must not use aliases.

### 3. A regex that encoded the encoding, not the fact

`JsonLd.astro` hardcoded the hours at two sites, rendered on every page in every
locale by `BaseLayout.astro`:

```astro
opens: '09:00',
closes: '12:00',
```

The guard from instance 1 is shaped `\d{1,2}:\d{2}\s*(AM|PM)`. Twenty-four-hour
time carries no meridiem, so it was structurally invisible.

Had this shipped, the visible pages would have said 1:00 PM while
`openingHoursSpecification` — what Google's hours panel, Apple Maps and voice
assistants read — said noon. **Worse than the original bug**, which at least was
consistently wrong. It reaches people who never load the site.

Found by code review, not by any test. Now guarded separately:

```ts
const offenders = FILES.filter(
  (f) => rel(f) !== DATA_FILE && /\b(opens|closes)\s*:\s*['"`]\d{1,2}:\d{2}/.test(code(f)),
);
```

**Enumerate every textual encoding a fact takes in the codebase — 12-hour,
24-hour, 上午/下午 — and write one assertion per encoding.** Do not generalise
into one clever regex; that is the move that produced the gap.

### 4a. A completeness check scoped to a subset

A new locale key used `''` as its English value so English readers would see no
marker. `npm test` passed — because `locale-coverage.test.ts`'s "no empty or
whitespace-only values" assertion iterates `['zh-hant', 'zh-hans']`. **`en` was
never in scope.** Not a near miss; a design gap.

**When a test iterates a filtered subset, ask whether the invariant is true only
for that subset or for the whole domain.** This one is true for the whole domain.

### 4b. `||` on authored content — a different bug entirely

The empty string then hit `getTranslation`:

```ts
return value || key;        // src/i18n/locales.ts:185
```

`''` is falsy, so the function returned the **key**, and every English page
rendered the literal text `footer.englishOnly` in its footer.

This one is *not* a check-scope failure. No check was pointed at it, narrow or
otherwise. It is a plain coercion bug — the same species as `if (count)`
misfiring on `count === 0` — and filing it with the others would send the next
reader looking for a broader test when the fix is one character.

**Still live.** It was worked around by making the value non-empty, not fixed.
Verified 2026-08-07 by injecting an empty value at runtime: `getTranslation`
returns the key. `??` is the fix.

### 5. A grep proves a string exists, not that the code runs

While writing up instance 1, this document's own author reported that `/hours/`
was "linked from the main nav and from the location page," in a design spec, an
implementation plan, and a merged PR body.

It is not in the nav. `Navigation.astro` and `MobileNav.astro` link home, about,
services, insurance, location and contact. `/hours/` appears in
`PageNav.astro:12` — and **nothing imports `PageNav.astro`**. It is dead code.
`grep -rn "/hours/" src/` found it, and "appears in a file called PageNav" was
read as "is in the nav."

The page is genuinely reachable — `location.astro:73` links it and it is in the
sitemap — so the underlying defect was real. The severity was inflated by a
check that answered "does this string appear" when the question was "does this
code run."

**A grep is an existence proof about text.** For a component, confirm something
imports it. For a route, confirm it appears in `dist/`.

## 2026-09-23: two more, from a red team, and a fourth shape

### 6. A gate that reads the structured data and never the sentence

`/articles/` told readers its guides were "written from official sources **and
reviewed by Dr. Chang**", and `/articles/how-we-write/` said "**Every article is
reviewed twice before it is published**" — in all three locales, for a day,
while both published articles rendered "Awaiting review" a few centimetres
lower and carried `lastReviewed: null`.

The review gate built for exactly this was working perfectly. It checks that a
page marked `data-unreviewed` emits no `reviewedBy`/`lastReviewed` in its
JSON-LD, and that every article page carries the byline marker. Both held. The
false claim was **prose on a different page**, which no check inspected.

The machine-readable half of the claim was guarded; the half a patient reads
was not.

Fixed by rewriting both strings and adding the missing guard: while any
registered article has `lastReviewed: null`, **no locale string may assert a
completed review** (`tests/data/articles.test.ts`). It needed negative
lookbehinds so the new truthful copy — "states whether Dr. Chang has reviewed
it", "has no 'Medically reviewed by' line" — does not trip it.

### 7. One existence check, two places that needed it

`src/i18n/alternates.ts` resolves hreflang alternates and asks
`pageExistsIn()` before advertising a locale — the fix from todo 005.
`LanguageSwitcher.astro`, the control a reader actually clicks, built the same
URLs by string substitution and asked nothing. On `/privacy/` and
`/accessibility/`, which exist only in English, it offered 繁體 and 简体 links
to four URLs that **404 on production**.

The machine-readable half — the `<link rel="alternate">` tags Google reads —
was correct. The visible control sent the Chinese-speaking reader this site
exists for to a dead page.

Fixed by giving the switcher the same existence check (unavailable locales
render disabled, with the existing "(English)" convention), and by adding the
check nothing had: `tests/routes/internal-links-exist.test.ts` fails if any
internal `href` in the build points at a path that was not built. It was shown
red against exactly those four paths.


## 2026-10-15: two more, and both were checks that never looked at all

### 8. A guard that skipped on every deploy

`tests/routes/internal-links-exist.test.ts`, added after instance 7, reads the
built site and calls `it.skip` when `dist/` is missing. `deploy.yml` runs
`npm test` *before* `npm run build`, so on every deploy from 2026-09-23 to
2026-10-15 `dist/` was missing and the guard skipped. The deploy log said
`288 passed | 1 skipped`, and a skip reads as noise. Found by running the suite
with `dist/` moved aside, the way CI does. Fixed in #94: a post-build step runs
the file with `REQUIRE_DIST=1`, under which a missing `dist/` fails. The first
deploy after the fix reported `2 passed` for that step (Actions run
38860318520). A skip is a check that didn't run; count it as one.

### 9. Every check asserted what the site permits; none saw what Google did

CLAUDE.md said the Chinese pages were "indexed" since 2026-09-22, "verified on
production": no `noindex` meta, 13 URLs per locale in the sitemap, robots.txt
open. All true. The first read of Search Console on 2026-10-15 found **one page
in Google's index, the home page, and zero excluded**. Google had never
discovered the other 40. The child sitemap `/sitemap-0.xml` read "Couldn't
fetch" and was never retried, although the live file was valid.

`verify-build` checks that the sitemap and the robots meta agree. The robots
gate test covers both states of `ALLOW_INDEXING`. Each is correct, and each is
about *permission*. The defect was in a system this repo does not control and
had not opened in the three weeks since the property was verified. The word
"indexed" in the docs was the error: it described the outcome while the
evidence covered only the precondition. No local check can fix this. Use
Search Console's Pages report as the source for any "in Google" claim.

## 2026-12-07: two more, where the evidence was right and read too narrowly

**The office hours broke mid-time, 17 times.** A design reviewer, working from
screenshots, noticed the zh-hant location page at 390px rendering
「上午9:00 – 下」 on one line and 「午1:00」 on the next. Every check in the repo
was green, and correctly so: the string in `locales.ts` is right, the built HTML
is right, the hours e2e spec found the right text. A line break is a fact about
*layout*, which no source, HTML or text-content assertion can see. Chinese may
break between any two characters; English broke at the space before PM.

The reviewer saw one instance. A test written before the fix, measuring the
client rects of every rendered time token on every page that shows the hours, in
all three locales at 320/390/768/1280, found **17**: twelve Chinese, five English
(including `/contact/` at 768px, which nobody had reported). Fixing the one page
the reviewer named would have left sixteen. This is the "verify against the
invariant, not against your diff" rule applied to rendering: measure every place
the fact renders, not the place someone happened to look. Fixed in #112 with
`.hours-text { word-break: keep-all }` on every element that shows
`hoursWeekday` and a no-break space in `to12Hour`; each half was shown to be
necessary by reverting it and watching only its own locales go red.

**A Search Console fix was declared dead because the wrong report was read.**
On 2026-12-05 the indexing requests from 10-16 were judged to have done nothing,
and the 12-05 repeat was recorded the same way, from the Pages report, which
still showed one indexed page. Crawl Stats, read 12-07, showed Googlebot had
fetched only `/` in 90 days and then fetched all seven requested pages on the
morning of 12-05. The Pages report lags by days; reading it hours after an
action can only confirm the old state. The data was accurate. It was the wrong
instrument for the question "did the request cause a crawl", and CLAUDE.md
carried the wrong conclusion for two days.

Both are the same shape as the rest of this document with one twist: nothing
was misconfigured or skipped. The check that existed answered a different
question from the one being asked.

## 2026-12-08: every layout test ran at one text size, in one font

**The site's own A+ control broke the layout, and no test had ever pressed it.**
The header spec, the mobile-layout spec and the overflow checks all ran at 100%
text. At 125% and 150%, the sizes the control exists for, the desktop header
(made `flex-nowrap` in #109 that morning) scrolled the page sideways by up to
387px, and six phone pages scrolled by up to 83px. Both were live; the phone
ones predated the session. A test at 125/150% (#115, #117), written before
the fixes, found more than a manual scan of production had: `/about/` and
`/services/` were in neither the bug report nor the scan's page list.

Three causes, none font-specific, each found by tracing the box chain rather
than guessing:

- a flex item's `min-width: auto` holds it at its longest word (hero column,
  About certification card): `min-w-0`;
- in a **centered column** flexbox the item takes its fit-content width, so
  `min-w-0` does nothing; it needs `max-w-full`. The first hero fix was
  `min-w-0` alone and the test stayed red on phones;
- an unbreakable string (the email address; letterspaced caps in a button)
  spills out of a box that itself fits. **No element overflows, so an
  element-box check names nothing.** The new test walks text nodes' client
  rects and names the text.

**Two more blind spots in the measurement itself**, both from the header work:
`scrollWidth` cannot see **leftward** overflow (the first 44px build pushed
"−" off the left edge at 320 and the overflow check passed), and a
**viewport** check cannot see a control that overruns its own **row** while
still fitting on screen (49px on macOS, invisible until CI's wider Linux fonts
pushed it off screen). Both checks now assert containment in the row and the
viewport, not page scroll.

**CI's fonts are a different test environment, not noise.** Three failures
this session reproduced only in Linux WebKit: the row overrun, then a 52px
overrun from the filled number button, then a 9px location-page overflow
caused by #116's own fix. Each time the Mac passed with a few pixels of slack.
A Verdana/Hiragino stand-in in local WebKit reproduced each failure (within
~9px of CI) and confirmed each fix before pushing, which beat push-and-wait.
"A layout fix that depends on font metrics is not a fix" held every time: the
fixes that stuck (wrap instead of nowrap; `overflow-wrap: anywhere` as a last
resort) are font-independent, and the spacing trims only buy margin.

**A no-break space does not hold an en dash.** Keeping 「上午9:00 – 下午1:00」 on one
line with `\u00a0–\u00a0` still broke after the dash in 10 places: the dash
is line-break class BA, and UAX #14 rule LB12a permits a break before a
no-break space that follows BA. A word joiner `\u2060` after the dash
forbids it (LB11 outranks LB12a). The test went red, then red with NBSP only,
then green, which is how the intermediate "fix" was caught before it shipped.

## The three shapes, and why the distinction matters

These are not one pattern. Sorting them changes the fix:

| Shape | Instances | Fix |
|---|---|---|
| **Entangled oracle** — pass/fail computed from the same mutable source being validated | 1 | **Replace.** Widening cannot help; both sides move together. Assert existence or uniqueness, never equality against the current value. |
| **Scope-narrow** — sound within its scope, and the defect lives outside it | 2, 3, 4a, 5 | **Widen** the domain the same check already covers: the other resolver, the other encoding, the other locale, the import graph rather than the text. |
| **Unasked** — no check exists; nothing was green because nothing was asked | 4b | **Write one.** Do not file it as a scope problem. |
| **Medium-blind** — the guard inspects one representation of a claim while the claim also lives in another | 6, 7 | **Guard the representation a human reads**, not only the one a machine parses. Ask: if this claim were false in prose, in a binary header, or in a second component doing the same job, what would catch it? |

Instances 6 and 7 sharpen the whole document. Every entry here is ultimately a
mismatch between *where a fact can live* and *where a check looks* — text vs
pixels, one locale vs another, structured data vs prose, the tags in `<head>` vs
the control in the page. The question that would have caught all seven is not
"is there a test?" but:

> **Which representations of this claim exist, and which one does the guard
> actually read?**


## What to do instead

1. **Never assert a copy equals the current source.** Assert the fact appears in
   exactly one place.
2. **Name which resolver, encoding, locale or scope each green check exercises**
   before treating it as evidence. "Tests pass" is evidence about the assertions
   written, and nothing else.
3. **End verification at the built output**, in the form it will really be read:

   ```bash
   ALLOW_INDEXING=true npm run build
   grep -rlo '"closes":"12:00"' dist/ || echo "OK"
   grep -rE 'aria-label="[A-Za-z]' dist/zh-hant dist/zh-hans
   ```

   `verify-css.mjs` and `verify-build.mjs` check the contradictions someone
   already thought to encode. Exit code 0 means "no *known* contradiction."
4. **Make every new guard fail first, by mutating the real defect back in.** A
   mutation that does not change the file proves nothing — see
   [`tailwind-palette-classes-bypass-theme-tokens.md`](../ui-bugs/tailwind-palette-classes-bypass-theme-tokens.md).
   Instance 1 *did* fail first and was still invalid, because it was made to fail
   against a value that later moved. Failing once is necessary, not sufficient.

## Still open

- **Real Android/Linux fonts are tested only in CI.** Local runs and every
  production check use macOS fonts; the Verdana stand-in approximates CI's
  width (it ran ~9px narrow) and is not a substitute for it.
- **At A+ 150% on a 320px phone a word wider than the screen breaks mid-word**
  ("Immigrat/ion"). `hyphens: auto` would fix it and also re-hyphenate
  headings at 100%, so it is not used. Accepted, not solved.

- **No check reads a binary's metadata beyond images.** `tests/assets/image-metadata.test.ts`
  now parses JPEG EXIF for GPS after a home address shipped in 90 files
  (see [`photo-content-outside-every-text-based-guard.md`](photo-content-outside-every-text-based-guard.md)),
  but PDFs, fonts and any future upload type are unguarded.

- **`getTranslation`'s `||` is unfixed** (`src/i18n/locales.ts:185`). Worked
  around, not repaired.
- ~~`PageNav.astro` is dead code carrying live hazards~~ — deleted in `34db7ab`;
  nothing references it (checked 2026-09-14).
- ~~No test catches a hardcoded English literal in a shared component's
  `aria-label`/`title`/`alt`/`data-label`~~ — `tests/i18n/shared-component-labels.test.ts`
  now does. Six had shipped to all 12 Chinese pages, fixed in `0a82988` and
  `40efe52`.
- **That test is itself scope-narrow, and a seventh shipped past it.** It matches
  literal *attributes*. A literal *text node* is outside its domain.
  `WeChatQR.astro` rendered `<p class="qr-label">Scan to chat on WeChat</p>` in
  the footer of all sixteen Chinese pages, while the same component's `alt` —
  which the test does see — was correctly translated two lines above. Found
  2026-09-14 by sweeping the visible text of built Chinese pages for English
  phrases, not by any test; fixed in PR #64 (`footer.wechatScan`). **No test
  catches a literal text node in a shared component.** The shape to search for
  is text between tags in `src/components/` and `src/layouts/` that is not an
  `{expression}` — the same widening this document recommends for instance 5.

## Related

- [`duplicated-facts-and-partial-fix-propagation.md`](duplicated-facts-and-partial-fix-propagation.md)
  — the hours were a seventh instance of that pattern. This document adds a
  failure mode it does not have: a guard *existed* and was defeated anyway.
- [`shared-data-module-locale-strings.md`](shared-data-module-locale-strings.md)
  — same file family. Instance 4a is the mirror of its finding: a check scoped
  to the Chinese locales is structurally blind to `en`.
- [`tailwind-v4-astro-silently-uncompiled.md`](../integration-issues/tailwind-v4-astro-silently-uncompiled.md)
  — "exit-code success is not output correctness for any tool that can no-op."
  Instance 2 is a second Astro-config trap: not a missing plugin, but the config
  file's own import graph resolving differently from the rest of the toolchain.
- [`tailwind-palette-classes-bypass-theme-tokens.md`](../ui-bugs/tailwind-palette-classes-bypass-theme-tokens.md)
  — the mutation-testing discipline these guards are held to.
