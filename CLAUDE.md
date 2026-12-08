# shengchangmd — working agreement

Astro 5 static site for Sheng Chang, M.D., a family medicine practice in
San Gabriel, CA. Trilingual: English, Traditional Chinese, Simplified Chinese.

## Reporting: be brutally honest

This is a real medical practice site. Wrong information on it has real
consequences for real patients. Therefore:

- **Never restate a subagent's or a tool's success claim as fact.** Verify it
  directly — load the page, read the built CSS, run the command — or label the
  claim as unverified.
- **Lead with what is broken, missing, or fabricated**, before what works.
- **No "production ready", "complete", or benchmark scores without evidence**
  you produced yourself in that session.
- **Name your own mistakes plainly.** No hedging, no burying them at the end.
- **Never invent factual content.** Not names, credentials, board
  certifications, insurance carriers, patient reviews, hours, addresses, map
  coordinates, or URLs. If a fact is unknown, leave a clearly-marked
  placeholder and say so.

This exists because an earlier session reported "Lighthouse 100/100/100/100",
"52/52 audits passed" and "17/17 tasks complete, production ready" for a site
that was rendering with **zero compiled CSS** — Tailwind had never been wired
into Astro. The same session shipped a fabricated Google Maps embed URL, an
invented insurance carrier list, and an invented Chinese name for the doctor.

Full write-up, including which prior reports are void:
[`docs/solutions/integration-issues/tailwind-v4-astro-silently-uncompiled.md`](docs/solutions/integration-issues/tailwind-v4-astro-silently-uncompiled.md).
`npm run build` now runs `scripts/verify-css.mjs` via `postbuild`, which fails
the build if the compiled CSS lacks real Tailwind output.

## Color rule (do not break this)

`--brand` **changes value between themes** — deep red `#8a2f3c` in light, a
lighter red `#e0a4ad` in dark. It used to swing red to **amber**, a 46 degree
hue change, and that swing is behind every contrast failure recorded below.
Since 2026-08-19 the hue holds and only lightness moves;
`tests/styles/contrast.test.ts` fails if the gap exceeds 25 degrees.

**Text and fill are separate tokens, and this is the subtle one.** `--brand`
has to be *light* in dark mode so it is legible as text on a dark page. A large
area *filled* with that same light value reads as a pink tint, not as the
brand — which is exactly what a full-width hero did. So:

- `--brand` / `--brand-strong` — foreground. Inverts.
- `--brand-fill` / `--brand-fill-strong` / `--on-brand-fill` — filled surfaces:
  heroes, filled buttons, the sticky call bar. **Does not invert.**
- `--surface-dark` / `--surface-deep` / `--on-dark` — the charcoal bands. Dark
  in *both* themes, so `--on-dark` is white in both. That is the one place a
  fixed light foreground is correct here, because the surface does not invert
  either.
- `--seal` — the name chop's cinnabar. Its own ink, deliberately not `--brand`.

**No contrast check can catch a fill/text confusion.** The pink hero measured
8.32:1 and passed everything. It was found by looking at the page.

Therefore:

- **Never** hardcode `black`, `white`, `#000`, `#fff`, or any fixed text color
  on a branded or colored background. It will be legible in one theme and
  invisible in the other.
- **Never pin a heading's color** inside a colored surface. Headings are
  `color: inherit` on purpose so the surface decides.
- Set the surface's own `color` to `--brand-contrast` and let descendants
  inherit. `--brand-contrast` is defined per theme to be legible on `--brand`.
- **A Tailwind palette class is a hardcoded color too.** `text-primary-700`
  looks brand-correct and is not — it resolves to a literal hex unless
  `global.css` redeclares it against a token. Grepping for `#fff` will never
  find it. Before using a brand-colored utility, confirm it is on the map in
  `global.css`, **including its `hover:`/`focus:` forms**, which Tailwind emits
  at higher specificity and which therefore override the base rule.

This caused two real bugs: dark text on the red insurance hero in light mode,
and light text on the light brand fill in dark mode — both from a single
`h1…h6 { color: var(--text-strong) }` rule that overrode the hero's own label
color.

The same hero produced a third on 2026-08-19, and it is the one worth studying
because **nothing could see it**: filled with `--brand`, it became a pale pink
banner in dark mode at a perfectly legible 8.32:1. Two sites were fixed, then a
grep for the *shape* rather than for what had just been changed found **37 more
across eight files**. Splitting `--brand-fill` out of `--brand` is the fix.
[write-up](docs/solutions/ui-bugs/raster-logo-cannot-serve-two-themes.md)
covers the related asset problem.

It caused three more on 2026-08-05, found in two passes because the first fix
corrected one entry of the map and not its siblings: every `text-primary-700`
link site-wide, the contact pages' phone number on hover (1.67:1 — the practice's
primary call to action, invisible on hover in dark mode), and the active nav
item's underline. **Verify the computed color in both themes, and hover in
both — a resting screenshot in one theme is not evidence.**
[write-up](docs/solutions/ui-bugs/tailwind-palette-classes-bypass-theme-tokens.md).

## Facts that must come from source, never memory

- Hours, address, phone, WeChat ID → `src/data/practice.ts` (single source of
  truth). The address lives there as `addressParts`; `practice.address` is
  derived from it, so the prose address and the JSON-LD `PostalAddress` cannot
  drift apart. Every `tel:` link reads `practice.phoneHref`, derived from
  `phone` as `tel:+1` plus its digits; 17 links on 11 pages hand-wrote a bare
  `tel:6265730055` until 2026-12-07 (#108). WeChat ID (`practice.wechatId`) is locale-neutral like phone and
  email, so it's interpolated directly into Chinese pages rather than routed
  through `getPracticeLocalized()`.
- **A fact copied into a second place will drift, and your fix will reach only
  one copy.** This happened six times in one session on 2026-08-05 — the false
  Alabama training claim, a fabricated map embed, the insurance carrier list,
  a hardcoded directions link, the JSON-LD address, and duplicated service
  names. The fix is to delete the second copy, not to remember it:
  [write-up](docs/solutions/logic-errors/duplicated-facts-and-partial-fix-propagation.md).
- Localized copy → `src/i18n/locales.ts`
- **Never interpolate `practice.*` directly into a `zh-hans`/`zh-hant` page or a
  shared component.** Route it through `getPracticeLocalized()` or
  `getTranslation()`. Those fields are English strings, so rendering them on a
  Chinese page produces sentences that switch language mid-clause. This shipped
  once, including via the shared footer, so it hit every Chinese page:
  [write-up](docs/solutions/logic-errors/shared-data-module-locale-strings.md).
- **Verify against the invariant, not against your diff.** Grepping for the
  strings you just fixed proves only that you fixed them. Search for the *shape*
  of the defect — that is what found a hardcoded English skip link on every
  Chinese page after a "no English remains" claim had already been made.
- Board certifications, license numbers, education → `src/data/practice.ts`
- **Publishing a fact does not remove the claim that contradicts it.** Before
  adding any constraint or limit, grep for its *negation* — in all three locales
  and in `JsonLd.astro`. Phase 3 of the 2026-08-06 batch published "we do not see
  patients under 18" onto a site that asserted "patients of all ages" in seven
  places, including "from newborns to seniors" in the structured data Google
  reads. No test can catch that: both sentences are well-formed on their own, so
  there is no invariant to assert — the search term has to come from imagining
  what the site might already say. `JsonLd.astro` is not a page and will not turn
  up in a page-by-page review; check it explicitly every time.
  [write-up, with worked examples for walk-ins, telehealth and cash-only](docs/solutions/logic-errors/publishing-a-fact-does-not-remove-its-contradiction.md).
- Map URLs → derive from `practice.address`, never hardcode coordinates or
  Google place IDs. `tests/data/source-integrity.test.ts` fails the build if a
  place id, a pre-baked embed URL, a latitude/longitude, or the street address
  or phone number appears anywhere outside `practice.ts`.

## The English here is AMERICAN English

The practice is in San Gabriel, California. Patients file USCIS forms, carry
Medi-Cal cards, and see American physicians. Write `pediatric`, `gynecology`,
`authorization`, `naturalization`, `license`, `practiced`, `organization`,
`color`, `center`.

This is a rule because the whole site was written in British English for two
weeks and nobody noticed until the owner did — eighteen occurrences live,
including `paediatric` and `gynaecology` in the patient-scope copy and a heading
reading "California Medical **Licence**" two lines from a data field named
`medicalLicenseNumber`. **Every one was a correctly-spelled English word**, so
typecheck, the build, 104 tests and every review passed.

`tests/i18n/american-english.test.ts` guards it now. **That test is a word list
and is weaker than it looks** — BrE and AmE differ word by word with no derivable
rule, unlike the Chinese locales, where cross-locale parity gives a structural
invariant. When something slips past it, add the word; do not conclude the guard
works. Its `-isation` pattern is the one part that catches words nobody listed.

Comments and docs follow the same standard, not for their own sake but because
the next writer mimics the surrounding style — which is exactly how the site
became consistent and consistently wrong.

## Trilingual content: English changes are not done until Chinese is done

**Any user-facing English string change — page copy, headings, button labels,
`aria-label`, `alt`, meta descriptions — lands in `zh-hant` and `zh-hans` in the
same commit.** Full guidance, including the Taiwan vocabulary tables, is in
[`.claude/skills/trilingual-content/SKILL.md`](.claude/skills/trilingual-content/SKILL.md).
Read it before touching copy.

Two things from it that are easy to get wrong:

- **Do not skip the translation because you are not fluent.** A baseline test had
  an agent decline with "the wording should come from you or a fluent reviewer
  rather than me inventing the phrasing." That sounds responsible and is not.
  **There is no `noindex` safety net any more** — both Chinese locales have been
  `reviewed: true` and indexed since 2026-09-22, so what you write is live and in
  Google the day it merges. That raises the bar for the translation; it does not
  make omission safer. Flag new Chinese copy for Dr. Chang's read in the PR
  description. An English-only change makes the
  Chinese page *actively wrong* rather than merely incomplete: if English gains
  "we do not accept walk-ins" and Chinese does not, silence tells a Chinese
  reader they may walk in. Translate it, flag it for review, do not omit it.
  The one real exception is a proper noun with no supplied Chinese name —
  guessing at those characters invents a fact.
- **Both Chinese locales use Taiwan Mandarin, in both scripts.** Simplified here
  means Taiwan wording in simplified characters, not mainland wording. Never
  `信息`/`网络`/`软件`/`视频`/`数据`; use `资讯`/`网路`/`软体`/`影片`/`资料`.
  Also never `医生`/`联系`/`普通话`/`身份`/`筛查`/`记录`; use
  `医师`/`联络`/`国语`/`身分`/`筛检`/`纪录`.
  **Never write `健保`** — that is Taiwan's National Health Insurance, which does
  not operate in California. Use full-width punctuation.
- **Do not verify Chinese against that word list.** It is a starting point, not a
  test, and checking against it returns a confident green while the same defect
  class sits in words nobody listed. That happened twice: a sweep verified "no
  信息/网络/软件/视频/移动/质量/数据/健保" and shipped with **31 instances of
  `医生`**; the sweep that fixed `医生` shipped with seven more concepts drifted,
  including `普通话` rendering under the homepage heading 看诊语言.
  **Use cross-locale parity instead** — for each concept, the Taiwan form's count
  in `zh-hant` must equal its simplified twin's count in `zh-hans`. Any
  inequality means one locale says something the other does not, whatever the
  word is and whether or not anyone thought to list it. Script and full account:
  [write-up](docs/solutions/logic-errors/simplified-is-a-script-not-a-dialect.md).
- **A shared component must not contain Chinese.** All translations live in
  `src/i18n/locales.ts` and are read with `getTranslation(locale, key)`. Do not
  start a second one.

  This is a rule because it happened: `HeroSection.astro`, `StickyCallBar.astro`
  and `Header.astro` each carried their own locale map, and that is where `医生`
  survived the sweep that fixed 31 instances elsewhere — the sweep read the pages
  and `locales.ts`, not those objects. Neither i18n test could see them either
  (`locale-coverage` imports `translations`; `shared-component-labels` matches
  literal attributes, not string maps), and `Header` used ternaries rather than
  an object, so even a search shaped for the other two skipped it. **Resolved
  2026-08-10** — all eight strings moved into `locales.ts`, rendered output
  byte-identical, and reintroducing either defect now fails the suite.
  Search for the *shape* (Chinese outside the translation layer), not the syntax.

This exists because six English `aria-label`s rendered on all 12 Chinese pages
for months — the strings a screen-reader user actually hears — while four of them
had translations sitting in `locales.ts` that nothing read.

### Articles

The registry is `src/data/articles.ts` — slug, title and summary keys, sources,
the date the sources were checked, and `lastReviewed`. Pages are locale-forked
`.astro` files under `src/pages/articles/`, `src/pages/zh-hant/articles/` and
`src/pages/zh-hans/articles/`, one per slug, and each must render
`ArticleByline`. The byline says "Medically reviewed by", **never "by Dr.
Chang"** — he reviews these; he does not write them. The owner's never-state
list applies to articles exactly as it does to the I-693 page: the exam fee,
whether vaccines are given in this office, the number of visits, turnaround,
and the lab location. Where a reader would want one of those, say to call. The
"What to bring" list lives once, in `src/components/WhatToBring.astro`, and
both the I-693 page and the article render it.

## Known open items requiring the owner's confirmation

**The batch of facts that arrived from the owner on 2026-08-06 is now fully
published** — all four phases of
[`docs/superpowers/plans/2026-08-06-owner-supplied-practice-facts.md`](docs/superpowers/plans/2026-08-06-owner-supplied-practice-facts.md)
shipped on 2026-08-07 (PRs #16, #24, #25, #26) and were verified against
production, not against a local build. Live: the license `A 33409`, the American
Board of Pathology certification, the Alabama pathology residency, the patient
scope limits, the six coverage types, and the four biography facts.

**The lesson from Phase 3, which applies to every future content change:
publishing a fact does not remove the claim that contradicts it.** The plan
described Phase 3 as publishing the scope limits. The site said the opposite in
**seven** places across all three locales — "patients of all ages", and in
`JsonLd.astro` "from newborns to seniors", which is what Google and voice
assistants read. Shipping the plan as written would have put "we do not see
patients under 18" and "patients of all ages" on the same page. No test catches
this; both sentences are individually well-formed. **Grep for the negation of
what you are about to publish, in every locale and in the structured data.**

- **Dr. Chang's review of the articles and the Chinese pages is the owner's to
  arrange, offline** (his decision, 2026-09-23). Do not track it here or ask
  about it again. The mechanism is unchanged and needs no chasing: while
  `lastReviewed` is null in `src/data/articles.ts`, an article carries the
  neutral "Drafted with AI assistance…" line and no review claim, on the page
  or in the structured data. If his review date ever arrives, setting that one
  field is what adds the "Medically reviewed by" line.
- **External listings (Google Business Profile, WebMD's wrong hours, the
  Chinese directories) are also the owner's, offline** (2026-09-23).
  `todos/009` keeps the research as reference; it is not an open task here.
- **No locale string may assert a completed review while an article is
  unreviewed** (`tests/data/articles.test.ts`). `/articles/` said its guides were
  "reviewed by Dr. Chang" and the method page said "every article is reviewed
  twice before it is published" — in all three locales — while both articles
  rendered "Awaiting review". The existing gate checked the byline and the
  JSON-LD and was blind to prose elsewhere on the site.
- **I-693 exams for children: yes** (Dr. Chang, relayed by the owner,
  2026-11-12: "I do that for the children too"). This is the one exception to
  the under-18 limit; general care stays adults only. The site had said the
  opposite in 11 places across three locales, including the FAQ JSON-LD. No
  minimum age was given, so none is published. Same day: the ABFM most recent
  certification is **2020**, not the scaffold's invented 2026.
- **The I-693 immigration medical exam page** at `/immigration-medical-exam/`
  went live 2026-09-22 (PR #67). **Deliberately general, by the owner's
  decision of 2026-09-21:** the fee amount, whether vaccines are given in the
  office, the number of visits, on-site vs. outside lab, and turnaround are
  not published, and patients call to ask. That is a choice, not a gap waiting
  to be filled — do not add these to the page or to articles, and do not keep
  asking for them. `doctorLanguages` (English, Mandarin) confirmed by the owner
  2026-09-21. The family medicine services page's line about
  例行預防接種與疫苗 / "routine immunizations" stays as it is: the owner said
  on 2026-09-21 to leave it. Do not re-raise it.
- ~~Doctor's Chinese name~~ — 张胜雄 / 張勝雄 confirmed acceptable by the owner
  (2026-07-29).
- ~~Office hours~~ — **9:00 AM – 1:00 PM confirmed by the owner 2026-08-06** and
  live. The site had said 12:00 PM, and before that the scaffold said 6:00 PM.
  `practice.ts` now holds `opens`/`closes` in 24-hour form as the single source
  and derives the display string; three tests guard it.
- **Insurance carriers.** ~~The generated list is live.~~ Removed 2026-08-05.
  `insurance.astro` had named eight carriers as accepted — Medicare, Medicaid,
  Blue Cross Blue Shield, Aetna, Cigna, United Healthcare, Anthem, Molina
  Healthcare — plus "We accept most major insurance plans", and claimed direct
  billing, self-pay discounts and payment plans. None of it was supplied by the
  practice. All three locales now say only that the office confirms coverage by
  phone, which is true whatever the answer turns out to be. **Do not restore a
  carrier list, or any "most major plans" phrasing, without the real list in
  writing.** No carrier logos either: reproducing the marks copies trademarks,
  and displaying them asserts network participation.

  **Update 2026-08-06: the owner supplied coverage in writing, and it is
  different in kind.** It names plan **types**, not carriers — Original Medicare
  (the red, white and blue card), Medi-Cal (the white card), HMO, PPO, private
  insurance and cash. That meets the bar set above, and it went **live on
  2026-08-07** (PR #25) on all three insurance pages. Each item is qualified by
  a note that the office confirms whether your specific plan is contracted.
  **That qualifier is load-bearing — do not tidy it away or move it below the
  fold.** "HMO" and "PPO" name plan structures, not networks, so an unqualified
  list would mislead a patient whose HMO has no contract here — the same harm
  the fabricated list could have caused. **The prohibition on carrier names,
  carrier logos and "most major plans" stands unchanged**, and is verified
  absent from the live HTML.

  The `.insurance-list` CSS that styled the fabricated carriers as a monochrome
  logo wall was deleted at the same time. It had outlived its list by a year —
  defined in all three insurance pages, referenced by no markup in any of them.
  Dead style is not neutral here: a logo-wall rule sitting ready in the file
  invites someone to fill it, and the thing it wants is the carrier list.
  `.coverage-list` replaces it and is deliberately a plain list, because plan
  types are not brands and should not carry a logo wall's visual weight.
- ~~ABP specialty wording~~ — **confirmed by Dr. Chang 2026-08-09**, relayed by
  the owner, who put the question to him directly. "Anatomic Pathology &
  Clinical Pathology" is approved as it stands. **Do not re-raise.** Worth
  keeping in mind, though: that phrasing originated in the **original scaffold**
  — the same source that fabricated the map embed and the carrier list — and it
  happened to be right. That is luck, not evidence, and it is not a reason to
  trust the scaffold's other output. The 1973 date is separately corroborated by
  Doximity.
- ~~Immigration medical exams~~ — confirmed 2026-07-29: Dr. Chang is listed in
  the USCIS Find a Doctor locator, i.e. he holds the **civil surgeon
  designation** and may complete **Form I-693**. Recorded as
  `practice.civilSurgeon`. Note the term misleads — "civil surgeon" is a USCIS
  designation for licensed physicians of any specialty, not a surgical
  qualification.
- **The Ph.D. is asserted, not evidenced.** Added 2026-08-05 on Dr. Chang's own
  say-so, relayed by the owner, after the concern was raised and he confirmed.
  Nothing else corroborates it: this repo held M.D. only, and his Healthgrades
  and Doximity profiles list M.D. only. **The owner's own detailed credentials
  list of 2026-08-06 also omits it** — it names ABFM, ABP and the National Taiwan
  University medical degree, and no doctorate. That was raised with the site
  owner on 2026-08-07 and he chose to leave it live. Recorded, not re-litigated;
  do not raise it again unless new evidence appears. **Institution, field and year are all
  unknown**, which is why it appears in `doctorName`/`credentials` and
  deliberately *not* in `education` — putting it there would assert that
  National Taiwan University granted it. Fill `education` in properly once those
  three facts arrive.
- **Stem cell therapy copy is minimal, live, and now confirmed as sufficient.**
  Dr. Chang was asked on 2026-08-09 and the answer was that nothing changes. The
  copy on `services.astro` therefore stays exactly as it is: it says the service
  exists, that it is by appointment only, and to call. It asserts no benefit,
  indication, success rate or safety claim, and it is deliberately excluded from
  the JSON-LD in `JsonLd.astro`.

  **Read that confirmation precisely. He approved the copy; he did not supply
  the specifics.** The type of product or procedure, the indications and the
  regulatory basis are *still unknown here*. So the prohibition is unchanged and
  is now permanent rather than pending: **do not expand this section.** There is
  nothing to expand it from, and the FDA and FTC have both acted on marketing
  claims for unapproved stem cell products. "The owner said the copy is fine"
  is not a source for a claim the copy does not make.
- **Medical-legal report scope: confirmed general, 2026-08-09.** Dr. Chang was
  asked and the answer was that nothing changes, so the deliberately general
  wording stands. It remains unknown — and unpublished — whether the service
  covers personal injury, IMEs, disability or workers' comp, who may instruct,
  and whether testimony is offered. Do not add any of that; none of it was
  supplied. The `TODO` in `services.astro` is resolved as "stays general".
- **Wake Forest University.** The owner asked whether Dr. Chang has a connection.
  Nothing was found in `practice.ts`, Healthgrades, Doximity, or search. His ABFM
  certification (1978) postdates his pathology residency (ended 1973), so a family
  practice residency in that gap would fit — but that is a hypothesis. Publish
  nothing on it without Dr. Chang confirming. The Arcadia History Collection's
  57 records (below) mention it nowhere either — another negative, still not
  proof of absence.
- **The Arcadia History Collection, and why its search must never be linked.**
  The Arcadia Public Library indexes **57 records** naming Dr. Chang at
  `arcadiahistory.andornot.net`. It is the only *public archival* corroboration
  this repo has for anything on the About page, and it confirmed the Apr–Jul
  2003 rotating mayoralty independently of the owner's bio. Two facts came from
  it and are now live in all three locales: he was the first Chinese-American
  Arcadia City Council member (1994) and the city's first Chinese-American mayor
  (2003), both per *Arcadia Weekly*.

  **Link individual permalinks only. Never link the search results.** The same
  57-record run also indexes a 2003 accusation that he embezzled ~$420,000 from
  the Access IPA medical group — which he denied, explaining he had moved funds
  between banks and moved them back, and over which he sued the two accusing
  doctors for libel — plus a 1994 election-fraud suit a judge dismissed for
  insufficient evidence. **The archive records no outcome for the embezzlement
  matter.** Linking the search would put those one click from a patient and give
  crawlers a path to them. `newspaper31226` additionally calls him Arcadia's
  first *Asian*-American mayor; that is deliberately off the page as a broader
  claim resting on one sentence.

  The collection's own terms prohibit reproducing its items in any form without
  written permission. The owner emailed `ref247@ArcadiaCA.gov` on or before
  2026-08-09; the prohibition stood, unmodified, for the ten and a half months
  this repo enforced it, because an unanswered request is not permission.

  **The owner confirmed permission is in hand, 2026-08-26.** This repo has not
  independently seen the library's written reply — the confirmation is the
  owner's own word, relayed the same way most facts on this site are (see
  "Facts that must come from source" above) — but it is the authority this
  repo has for the change. Three of the collection's photographs are now live
  on the About page (PR #56, merged 2026-08-26): the 1995 library
  groundbreaking and two council-chamber photos, in
  `public/images/recognition/`. They're used exactly as
  supplied, watermark and all — the owner's own choice, not an oversight.
  **Moved 2026-11-30:** with the rest of the recognition strip, these three
  now live on life.shengchangmd.com (repo thirstypig/sheng-chang-life), and
  `public/images/recognition/` is deleted from this repo. **A
  c.1996 portrait from the same collection is still not copied into `public/`**
  — permission covers what was actually requested and supplied, not the whole
  collection by extension; treat any *other* item from this archive as still
  requiring the same confirmation before it's copied, not assumed covered by
  this one.
- **Two videos of Dr. Chang were on the About page** from 2026-10-15 until
  **2026-11-30, when they moved to life.shengchangmd.com/videos/** (repo
  thirstypig/sheng-chang-life) and `VideoLinks.astro` was deleted here. Both
  from the September 26, 2026 Chinese American Museum gala and both on Min Mey
  Chang's own YouTube channel (`@minmeychang`), supplied by the owner. They
  rendered through `src/components/VideoLinks.astro` as **thumbnail links, not
  embeds**, for the same reason minmeychang.com gives: an iframe loads about a
  megabyte of Google JavaScript per visit. Before these, no video had been
  found despite targeted searching. Chinese-language press coverage is near-absent:
  the only hit for 張勝雄 is zh.wikipedia's Arcadia article listing him among
  three Chinese council members. 世界日報 / 星島日報 archives from that era are
  largely unindexed, so this is weak evidence, not a finding.
- **Two details normalised from the owner's bio text**, both worth confirming:
  "Arcadia city Library" was rendered as *Arcadia Public Library*, and the
  1994–1998 / 2000–2004 council terms are stated as given. The bio also said
  "practicing Family Medicine since 1997", which contradicted "moved to
  California in 1979" and the council dates; 1979 was used, matching the
  February 13, 1979 license issue date. A rotating mayoralty of April–July 2003
  is unusually short and is stated as supplied.
- **Doctor's portrait** comes from a photograph the owner supplied, cropped and
  color-corrected to `public/images/dr-sheng-chang.jpg` at 1024×1024. It is a
  banquet photo, not a studio headshot — serviceable, but a clinical portrait
  would suit the practice better. **As of 2026-08-20 it is on the About pages
  only**; the owner asked for the name chop in the home page hero instead.
- ~~Practice logo~~ — **the owner supplied Dr. Chang's real 篆書 name chop on
  2026-08-19 and it is live**: 張 in the full-height left column, 勝 above 雄 on
  the right. It ships as a 44 KB alpha mask painted with `--seal`, so one file
  serves both themes. The original photograph is in gitignored `src-photos/`.
  Do not replace it with a per-theme pair of PNGs — that is the duplicated-fact
  defect, and the reasoning is in
  [`docs/solutions/ui-bugs/raster-logo-cannot-serve-two-themes.md`](docs/solutions/ui-bugs/raster-logo-cannot-serve-two-themes.md).
- ~~The favicon is still the placeholder `SC` square~~ — **resolved
  2026-08-24** (PR #46, with the seal outline fixed same day in PR #49). It
  cannot use the mask technique — a favicon is a real image file and cannot
  take a custom property — so it ships as two exported PNGs,
  `public/favicon.png` / `public/favicon-dark.png`, behind
  `media="(prefers-color-scheme: dark)"` in `BaseLayout.astro`.
- **Hero photographs are still missing.** The owner is sourcing them. Heroes
  fall back to flat `--surface-dark` and the home page uses the chop
  (`media="chop"`), so nothing is blocked; swapping in a photograph is one prop.
  Slots: home 2400×1200, about/services/location 2400×1000. Anything with an
  identifiable patient needs written permission.
- **A crop of Dr. and Mrs. Chang** exists at
  `src-photos/dr-and-mrs-chang-crop.jpg`. Unused, and deliberately not in
  `public/` — anything there is served publicly, and whether Mrs. Chang has a
  role in the practice is unconfirmed.
- **The About-page recognition strip and the personal gallery went live**
  (PR #52, #53, #56, all merged and deployed 2026-08-26) and **moved to
  life.shengchangmd.com on 2026-11-30** (`/recognition/` and the unlisted
  `/family/`; repo thirstypig/sheng-chang-life). This repo's
  `/family-photos-2026/` is now a noindex stub linking there. What they
  held: certificates, civic
  photos, the Arcadia Police Department and Library groundbreakings, 2 City
  Council chamber photos, 2 podium speeches and 3 newspaper clippings — and
  an unlinked personal gallery at `/family-photos-2026/` with 83 photos (5
  moved to the recognition strip after initial publication; see Photographs
  below). The police HQ photo has a faintly visible license plate in the
  background — a parked car, incidental, not the photo's subject — the owner
  reviewed it and said it's fine as-is.
- **The recognition strip grew to 22 photos and gained a lightbox** (PR #59,
  merged 2026-08-27): the owner supplied 5 more photos directly — a 1998
  banquet welcoming an Inner Mongolia government forestry delegation, and 4
  Chamber of Commerce/mayoral plaques that independently corroborate the
  council terms (1994–1998, 2000–2004) and confirm the rotating mayoralty's
  dates in writing (Centennial Year, April–July 2003). The strip's
  click-opens-a-new-tab links were replaced by `src/components/PhotoGallery.astro`
  (deleted 2026-11-30 with the strip),
  a shared lightbox (caption, prev/next, keyboard nav, focus trap) used by all
  three locale pages — no external dependency, matching this repo's
  zero-npm-UI-package convention. **Two of the four new plaque photos needed a
  fix that a file-preview tool couldn't show**: `sips -r 90` physically
  rotated the pixels correctly, but left a stale `Orientation: Rotate 90 CW`
  EXIF tag from the original photo, which Chrome then applied a second time —
  invisible in Read/Preview (which ignore EXIF orientation) and only visible
  by opening the actual lightbox in a browser. Fixed with
  `exiftool -Orientation=1`. **Any future photo rotated with `sips -r` needs
  its EXIF orientation tag reset the same way, and must be verified in an
  actual browser, not a file-preview tool.**
- **A design spec exists for an unlisted admin page** to let the owner
  reorder/recaption/add/remove recognition photos himself via a
  GitHub-API-backed PR flow, without going through a full review each time —
  [`docs/superpowers/specs/2026-08-26-recognition-photo-admin-page-design.md`](docs/superpowers/specs/2026-08-26-recognition-photo-admin-page-design.md).
  Approved 2026-08-26, never built, and **superseded 2026-11-30** by the
  sheng-chang-life repo's archive editor, since the photos it would manage
  no longer live here.
- **Chinese SEO shipped 2026-09-14 (PR #64); the Chinese pages are indexed
  since 2026-09-22**, ahead of Dr. Chang's read — see the indexing paragraphs
  at the end of Deployment. Two owner decisions from 2026-09-14:
  the header wordmark shows 張勝雄醫師 / 张胜雄医师 on Chinese pages
  (`header.wordmark`; English keeps "Sheng Chang, M.D."), and the home `<h1>`
  carries a tagline under the unchanged name. **Still open:** `og-image.png` is
  English-only, so a Chinese page shared on LINE or Facebook shows an English
  card; a Chinese card must be rendered from a real font, never generated, and
  read character by character. Live Chinese copy not yet read by Dr. Chang
  includes every Chinese title and description, 「加州聖蓋博　家庭醫學專科醫師」,
  and 「取決於該方案的特約醫師名單」 — a fix for 「取決於網路內容」 ("depends on
  the internet content") in the load-bearing insurance qualifier. Page speed has
  never been measured here. Google Search Console (URL-prefix property
  `https://shengchangmd.com/`, verified 2026-09-23) was first read 2026-10-15:
  see the indexing paragraphs at the end of Deployment.
- **The Articles section and its first article, "What to bring to your I-693
  exam", ship WITHOUT Dr. Chang's medical review** (owner decision, branch
  `feat/articles-section`, 2026-09-22, reversing the build-blocking gate
  written earlier the same day). While `lastReviewed` is `null` in
  `src/data/articles.ts`, the article renders `articles.draftLine` — a
  neutral disclosure that makes no review claim, no "medically reviewed by"
  line — and the build no longer fails because of it. The rule now enforced
  by `verify-build.mjs` is narrower and permanent: an unreviewed article
  (any page carrying `data-unreviewed`) may ship, but it must never claim a
  review, on the page or in structured data — the build fails if such a
  page's JSON-LD contains `reviewedBy` or `lastReviewed`. Adding Dr. Chang's
  review date later is what adds the "Medically reviewed by" line and the
  `reviewedBy`/`lastReviewed` structured data; **never set `lastReviewed`
  without the owner relaying the date of Dr. Chang's review.**

## Photographs

**Strip every image's metadata before publishing it, and never re-add it.**
`scripts/prepare-photo-assets.sh` does this on export and
`tests/assets/image-metadata.test.ts` fails the build on EXIF GPS. This is a rule
because the doctor's home address shipped as GPS coordinates in 90 published
images while the repo's own privacy review — which looks at what a photo shows —
passed them all. Note also that three recognition photos needed their EXIF
`Orientation` baked into pixels before stripping; deleting the tag alone rotates
them in the browser. **The pre-strip images remain in this public repo's git
history. The owner decided on 2026-09-23 to leave them there** — an accepted
risk, not an oversight, taken knowing the address is recoverable with two
commands and that the account is on GitHub Free, where making the repo private
would take the site offline. Do not rewrite history or raise it again without a
fresh instruction; see `todos/012`.

Originals live in `src-photos/`, which is **gitignored on purpose**: this repo is
public, and the originals include full-resolution personal photographs of the
doctor and his wife that were never meant for publication. They were stripped
from git history while it was still unpushed. Only the derived portrait the site
actually renders is committed. Keep it that way — if the originals are ever
needed in version control, make the repo private first.

**A second source folder, `_Sheng Chang Photos/`, is also gitignored**, for the
same reason and by the same rule — it holds ~100 originals the owner supplied
on 2026-08-25 to sort into two destinations (see below). Any future addition to
either destination should be added to this file too and derived from that
folder with `scripts/prepare-photo-assets.sh`, not by hand-copying a file into
`public/`.

**Both destinations moved to life.shengchangmd.com (repo
thirstypig/sheng-chang-life) on 2026-11-30.** `public/images/recognition/`,
`public/images/gallery/` and `src/data/galleryPhotos.ts` are deleted here, and
`scripts/prepare-photo-assets.sh` must not be re-run in this repo (it would
recreate them); it stays for its `BLOCKED` list. The paragraph below records
what was published from that folder while it lived here.

**Two things were deliberately published from that folder, unlike `src-photos/`:**
a curated **22-photo recognition strip** on the About page (certificates,
civic/association photos, the police HQ and library groundbreakings, council
chamber photos, podium speeches, newspaper clippings, and — as of PR #59 — a
1998 delegation banquet and 4 Chamber of Commerce/mayoral plaques —
`public/images/recognition/`), and an **unlinked personal gallery** at
`/family-photos-2026/` (`public/images/gallery/`, 83 photos). That route is now
a one-sentence stub linking to life.shengchangmd.com/family/. It still hand-writes its own `<meta name="robots"
content="noindex, nofollow">` rather than using `BaseLayout` — that page must
**never** gain a nav/footer link, and must stay excluded from the sitemap filter
in `astro.config.mjs`. `tests/routes/gallery-unlisted.test.ts` guards both.

(The 3 Arcadia Public Library archive photos that were blocked here through
2026-08-25 are no longer — permission confirmed 2026-08-26; see "The Arcadia
History Collection" below.)

**Four photos are permanently blocked from ever appearing in either
destination**, found on final review before the first push: they show the
owner's home address and other named individuals' private correspondence (a
1986 letter from the Governor, a 1988 LAUSD letter, a 1988 campaign-donation
letter, and a Senator's letter). `scripts/prepare-photo-assets.sh`'s `BLOCKED`
list names all four source files — **never remove an entry from that list
without a fresh privacy review**, and never assume a photo is safe to publish
just because it isn't on the list; the list only encodes what has already been
checked, not what's clear. Full incident write-up, including why every
automated check in this repo passed while this was about to ship:
[`docs/solutions/logic-errors/photo-content-outside-every-text-based-guard.md`](docs/solutions/logic-errors/photo-content-outside-every-text-based-guard.md).

## Setup

```
npm install
npm run dev                          # http://localhost:3120
ALLOW_INDEXING=true npm run build    # 44 pages; postbuild runs verify-css + verify-build
npm test                             # 303 vitest tests (internal-links-exist's 3 skip with no dist/)
npm run test:e2e                     # 184 Playwright tests (92 x chromium, webkit) against dist/; build first
```

**`npm run build` on its own fails locally, and that is expected.** `ALLOW_INDEXING`
is set only in `.github/workflows/deploy.yml`, so without it every reviewed page
is built `noindex` while the sitemap still lists it — and `verify-build.mjs`
correctly refuses a build whose sitemap and robots meta contradict each other.
It reports all ten English pages, which reads alarmingly like a real regression.
Pass the variable to reproduce what CI actually does.

Tailwind v4 is wired via `@tailwindcss/vite` in `astro.config.mjs`, with global
styles and the theme in `src/styles/global.css`. Design tokens live in
`tailwind.config.ts`, loaded by the `@config` directive. Utility classes will
silently do nothing if that plugin is ever removed — verify visually after
touching the build config.

## Tests

Seventeen vitest files, 303 tests, run with `npm test` (the Playwright suite is separate; see below). **One of them reads `dist/` and
skips itself when there is none**, which is always the case in the pre-build
`npm test` step in CI. Since 2026-10-15 a post-build workflow step runs it
again with `REQUIRE_DIST=1` (see `internal-links-exist` below and todo 013):

- `tests/i18n/locale-coverage.test.ts` — the i18n layer. Also asserts that
  `getTranslation` returns an empty string **as-is** rather than treating it as
  missing, and that no locale leaves a value empty — **including `en`**. The
  emptiness check used to iterate the two Chinese locales only, so `en` was
  structurally outside what it could see, and a footer key with an empty English
  value made `getTranslation`'s old `return value || key` render the literal text
  `footer.englishOnly` on every English page
- `tests/i18n/shared-component-labels.test.ts` — no shared component may carry a
  literal `aria-label`, `title`, `alt` or `data-label`. A literal there cannot
  vary by locale, so it renders English on every Chinese page. Six shipped that
  way and reached screen-reader users on all 12 Chinese pages; four of the six
  had translations sitting unused in `locales.ts`. The test matches literals and
  ignores `{expressions}`, so it flags the defect by construction rather than by
  trying to detect English. **It sees attributes only — a literal text node is
  outside it.** `WeChatQR.astro`'s visible caption "Scan to chat on WeChat"
  rendered in English on all sixteen Chinese pages until 2026-09-14, two lines
  below an `alt` the test correctly checked. No test covers text nodes yet.
  Both of the above are written up in
  [`docs/solutions/logic-errors/green-checks-that-cannot-see-the-defect.md`](docs/solutions/logic-errors/green-checks-that-cannot-see-the-defect.md)
- `tests/data/source-integrity.test.ts` — guards facts against being stored
  twice: the address must stay derived from `addressParts`, no file outside
  `practice.ts` may restate the address or phone or build a `tel:` link (and
  `phoneHref` must match `tel:+1` and ten digits), no hardcoded map URLs, place
  ids or coordinates, and no locale key may be defined without a page reading it.
  That last rule used to name `serviceCards` explicitly, so `patientScope` and
  `coverage` were structurally outside what it could see when they were added on
  2026-08-07 — the same shape as the emptiness check that iterated only the two
  Chinese locales. It now derives the block list from `translations.en` itself,
  so the next block added is covered without anyone remembering
- `tests/i18n/taiwan-register.test.ts` — both Chinese locales stay Taiwan
  Mandarin. Two assertions, and the second is the one that matters. A banned-word
  table catches known mainland forms; **cross-locale parity** requires the Taiwan
  form's count in `zh-hant` to equal its simplified twin's count in `zh-hans`,
  which needs no vocabulary knowledge and so catches words nobody listed. That
  distinction is not theoretical: a wordlist sweep let `医生` through 31 times,
  and the sweep that fixed `医生` let seven further concepts through. Its corpus
  is the locale-forked pages **plus** each locale's subtree of `locales.ts` —
  `普通话` hid in `practiceLocalized.languages` and rendered under the homepage
  看诊语言 heading, invisible to a pages-only sweep. Since 2026-09-21 the page
  read is **recursive** and includes Markdown under `src/content/` in a
  `<locale>/` folder (`american-english` got the same widening, for `en/`).
  Both used to read one directory level, so a page in a subfolder or an
  article would have passed while saying 医生 or "colour" — demonstrated by
  planting both, with every language test still green. The key-by-key zip
  has exactly one exemption, `ZH_HANS_ONLY_INSERTIONS`: `aboutPage.lifeLink`
  in zh-hans adds （繁体中文） because the life site it links has no Simplified
  pages. The insertion is stripped before zipping, not skipped, and a test
  fails if it outlives its reason. Do not grow that list to make a mismatched
  translation pass
- `tests/i18n/alternates.test.ts` — the hreflang cluster, now computed in
  `src/i18n/alternates.ts` rather than inline in `BaseLayout.astro`, where no
  test could reach it. Covers nested routes and canonicals without a trailing
  slash (both used to emit no alternates, silently) and an `x-default` that is
  omitted when no English page exists, instead of pointing at one that was
  never built. **A dynamic route (`articles/[slug].astro`) has no per-page
  file, so the filesystem check cannot see its locales; such a page must
  declare them.** Until it does, `verify-build`'s self-referential-alternate
  check fails the build
- `tests/routes/robots-gate.test.ts` — the `ALLOW_INDEXING` gate in both states,
  which `verify-build.mjs` cannot cover because it only ever sees one build
- `tests/styles/theme-token-coverage.test.ts` — the hand-maintained color map
  in `global.css`. Fails if any themed utility class used in a template is not
  redeclared against a token, **including its `hover:` variant**, which Tailwind
  emits at higher specificity. Four instances of that omission shipped on
  2026-08-05; the first three were found by eye, one pass at a time, and the
  fourth (`hover:bg-primary-50`, a near-white panel under amber text) was found
  by this test. It also asserts the dark block still redefines `--brand`, since
  every other assertion here passes if it stops
- `tests/styles/contrast.test.ts` — the only check here that resolves a color.
  Parses both token blocks out of `global.css` and computes WCAG contrast for
  every foreground/background pair the design relies on, in both themes. It
  also pins the invariant behind the 2026-08-19 retone: **`--brand` must not
  change hue between themes**. The old palette swung deep red to amber, a 46
  degree gap, and every contrast failure recorded here traces back to reasoning
  about one theme's brand while looking at the other's. Anything past 25 degrees
  fails. `--seal`, the name chop, and `--brand-fill`, the non-inverting filled
  surface, each get their own assertions. `--brand-fill`'s include that it is
  *darker than its own label* — a fill lighter than the text on it is the
  signature of pointing it back at `--brand`, which is what turned the
  insurance hero pink
- `tests/assets/css-referenced-assets.test.ts` — every `url()` in a stylesheet
  or a scoped `<style>` block resolves to a real file in `public/`.
  `verify-build.mjs` sounds like it covers this and does not: it reads
  `<img src>`, `<script src>` and `<link href>` out of the built HTML and never
  looks inside CSS. Demonstrated on 2026-08-19 by deleting
  `public/images/chop-mask.png` — 184 tests passed, the build succeeded, and
  verify-build reported "58 referenced assets all present" while the practice's
  logo was invisible on all 22 pages in both themes. A mask with no image paints
  nothing; it does not fall back and it does not warn. Also checks the PNG magic
  bytes and the alpha channel, since a flattened re-export is still a valid PNG
  and would render the mark as a solid square
- `tests/assets/image-metadata.test.ts` — no published image may carry EXIF GPS.
  It parses JPEG segments directly rather than shelling out to `exiftool`, which
  CI does not have. It exists because **90 of 189 published images carried the
  doctor's home address as GPS coordinates**, ~14 of them on the indexed About
  page, for weeks. The August 2026 privacy review that blocked four photos read
  what the pictures *showed*; nothing reads what the files *carry*. Stripping now
  happens in `scripts/prepare-photo-assets.sh` on every export. Since the
  recognition strip and gallery moved out on 2026-11-30 the portrait is the
  only JPEG left, so the anti-vacuity check names that file instead of
  requiring more than 50
  ([write-up](docs/solutions/logic-errors/photo-content-outside-every-text-based-guard.md))
- `tests/routes/internal-links-exist.test.ts` — every internal `href` in the
  built site must point at a page that was built. `LanguageSwitcher.astro` built
  locale URLs by string substitution and offered 繁體/简体 links on the two
  English-only pages; all four 404'd on production, while the `<head>` hreflang
  tags — which do check existence — were correct. A guard on the machine-readable
  half, none on the control a reader clicks. **From 2026-09-23 to 2026-10-15 it
  never ran in CI**: `npm test` runs before the build, so `dist/` was absent and
  the file skipped. The deploy workflow now runs it again in a post-build step
  with `REQUIRE_DIST=1`, under which a missing `dist/` fails instead of
  skipping (todo 013). A new test that reads `dist/` needs adding to that step
  — the pre-build `npm test` will skip it. A second assertion (2026-12-05)
  fails on any internal link to a page directory without a trailing slash:
  GitHub Pages answers `/about` with a 301 to `/about/`, and the existence
  check passes either way. `src/i18n/nav.ts` emitted 18 such links, one per
  nav and footer entry in each locale
- `tests/routes/gallery-unlisted.test.ts` — the personal gallery page's
  must-stay-unlinked invariant: no import of `BaseLayout`/`Header`/
  `StickyCallBar`/`WeChatQR`/`CallButton`/`Footer`, a hardcoded (not computed)
  `noindex` meta tag, and an explicit exclusion in `astro.config.mjs`'s sitemap
  filter, and since 2026-11-30 that the route is a stub: it links
  `https://life.shengchangmd.com/family/` and renders no `<img`. Guards the exact regression that happened once during development —
  the page correctly rendered `noindex` while still being auto-discovered into
  the sitemap by Astro's sitemap integration, caught only by a human reading the
  built sitemap file, not by any test. Also asserts the asset-prep script's
  `BLOCKED` list names every currently-excluded source file, so a future re-run
  cannot silently resurrect a privacy-cut photo
- `tests/routes/about-life-link.test.ts` — all three About pages link
  life.shengchangmd.com (zh-hans to the Traditional pages, since the life site
  has none in Simplified) through `aboutPage.lifeLink`; the zh-hans label says
  繁体中文; and no file under `src/` references `/images/recognition/` or
  `/images/gallery/`, the directories that moved out on 2026-11-30
- `tests/data/immigration-exam.test.ts` — pins the rule that a null fact in
  `practice.immigrationExam` renders no line, and pins the live unknowns
  (`feeAmount`, `vaccinesOnSite`, `typicalVisits`) to `null` until the office
  confirms them in writing. Also asserts the FAQ schema is built from the same
  data the page shows, and that the English languages line uses a serial comma
  while both Chinese locales stay joined with 「、」
- `tests/data/articles.test.ts` — the article registry in `src/data/articles.ts`:
  every entry has sources, ISO dates, and a title and summary in all three
  locales; every registered article has a page file in all three locales; and
  **no article page exists without a registry entry**, because the review gate
  in `verify-build.mjs` only sees pages that render `ArticleByline`, which reads
  the registry. Also pins that the `MedicalWebPage` schema omits `reviewedBy`
  and `lastReviewed` until the article is reviewed — naming a reviewer on an
  unreviewed page is the claim the gate exists to prevent

Deliberately narrow. Every test prevents a regression that has actually happened
here, and all of them are for defects that typecheck and build cleanly:

- a value in `practice.ts` with no counterpart in `practiceLocalized`, which
  falls back to English and so leaks English onto a Chinese page
- a key present in `en` but missing from a Chinese locale, which makes
  `getTranslation` return the key itself, so a patient sees the literal text
  `hoursWeekday`
- a Chinese value left byte-identical to its English counterpart
- both fallback paths returning something renderable rather than `undefined`

**In CI.** `.github/workflows/deploy.yml` runs `npx tsc --noEmit` then `npm test`
before the build, so a typecheck or locale regression blocks the deploy rather
than shipping. After the build, a **Build-output tests** step runs the vitest
files that read `dist/` (today only `internal-links-exist`) with
`REQUIRE_DIST=1`; a new test that reads `dist/` must be added to that step, or
it will only ever skip. The Playwright suite runs after it, against `dist/`
(see above); `ci.yml` runs the same steps on pull requests. `postbuild` then runs `scripts/verify-css.mjs` and
`scripts/verify-build.mjs`, which assert against the built output — that a
referenced asset exists, that the sitemap and the robots meta tag agree, that
JSON-LD's address matches `practice.ts`, that no page names the retired
host, and — since 2026-09-14 — that every Chinese page's `<title>`, meta
description and `og:site_name` is Chinese and free of the English doctor name,
and every `og:locale` is `language_TERRITORY`, and — since 2026-09-21 — that
the I-693 page's FAQPage JSON-LD is built from the same FAQ the page shows,
and — since 2026-09-22 — that no page carries `data-unreviewed` (the article
review gate), that every article page carries `data-article-byline` (so an
article page that skips `ArticleByline` cannot slip past that gate), and that
the I-693 page's and the article's "What to bring" lists are identical.
Those are contradiction checks; none of them can be seen from source. The
`og:locale` one exists because eight Chinese titles interpolated
`practice.doctorName` and `og:locale` emitted `zh-Hant`, and both looked
correct in source
([write-up](docs/solutions/logic-errors/shared-data-module-locale-strings.md)).

### Playwright (browser) tests

Six spec files under `tests/e2e/`, 92 tests per browser, run in Chromium and
WebKit (184 total) with `npm run test:e2e`. They load the **built** site through
`astro preview` on port 3121 (`playwright.config.ts`), so build first with
`ALLOW_INDEXING=true npm run build`. Vitest only collects `*.test.ts`, so the two
runners never pick up each other's files. Every check below is one that no
source- or HTML-reading test can make: a computed color, a hover state, a
stored theme surviving a reload, a link followed to where it lands, a layout at
phone width. They assert DOM state and computed styles, never screenshots.

- `call-the-practice.spec.ts` — on the home page in all three locales, every
  phone link and the sticky call bar dial a `tel:` built from `practice.ts`,
  and their text reaches 4.5:1 against the background actually behind them
  (ancestors walked until one is opaque, gradients counted stop by stop) at
  rest and on hover, in both themes. The shared contrast helper is in
  `tests/e2e/helpers.ts`
- `hours-and-address.spec.ts` — `/hours/` and `/location/` in all three locales
  show the hours and address as `practice.ts` and `locales.ts` give them, the
  Google and Apple directions links and the map embed are built from
  `practice.address`, the full-hours link on `/location/` is an outline (not a
  third filled button; design review 2026-12-07) legible at rest and on hover
  in both themes, and the hand-written Chinese hours strings state the same
  clock times as `practice.hours.opens`/`closes`, and that no clock time
  (上午9:00, 下午1:00, 9:00 AM, 1:00 PM) breaks across lines on any of the seven
  pages that show the hours, at 320/390/768/1280. Seventeen did until
  2026-12-07: Chinese breaks between any two characters (fixed by `.hours-text`,
  `word-break: keep-all`, on every element showing `hoursWeekday`) and English
  broke at the space before PM (fixed by a no-break space in `to12Hour`). And the whole range (上午9:00 – 下午1:00, 9:00 AM – 1:00 PM) stays
  on one line, so the only break is after the day label: it broke at the dash
  on 13 page/width combinations in all three locales until 2026-12-08. **No-
  break spaces alone do not hold an en dash**: the dash allows a break after
  it and UAX #14 rule LB12a lets that break happen even before a no-break
  space, so the strings carry a word joiner (`\u2060`) after the dash. On
  `/location/` the label stacks above the value below 480px, because the
  unbreakable range beside a 100px label overflowed a 320px screen by 8px
- `language-switch.spec.ts` — every page in `dist/` with a switcher (41 today;
  the floor is 35, so it cannot pass on an empty build): each link goes to the
  same page in the target locale, returns 200 with the right `<html lang>`
  and canonical, and a locale is shown as unavailable only if that page was
  really not built. Plus a clicked round trip en → zh-hant → zh-hans → en
- `theme-toggle.spec.ts` — the toggle flips `data-theme`, persists across a
  reload and navigation against the OS preference in both directions, and in
  dark mode the insurance hero and the sticky call bar resolve to
  `--brand-fill`, not `--brand`. The home hero is not a branded surface (it is
  the chop on a neutral gradient), so the insurance hero, the one that turned
  pink on 2026-08-19, is the one asserted
- `mobile-layout.spec.ts` — at 320 and 390 px, on home, about, services, the
  I-693 page, hours and location in all three locales: nothing sticks out past
  the right edge, and the sticky call bar is inside the viewport, uncovered, at
  least 44×44, and still there after scrolling to the bottom. And at the site's own A+ sizes
  (125%, 150%) on those pages plus contact and insurance, nothing scrolls
  sideways, with the offending *text* named even when its box fits. Until
  2026-12-08 every layout test ran at 100%, and A+ on a phone scrolled six
  pages sideways by up to 83px, for the readers who press it. Three causes,
  none font-specific: a flex item's `min-width: auto` (hero column; About
  certification card), a centered column item's fit-content width (hero on
  phones needs `max-w-full`, not `min-w-0`), and unbreakable strings (the
  email address; letterspaced caps in `CallButton`). `body` now has
  `overflow-wrap: break-word` and `CallButton` `overflow-wrap: anywhere`.
  At 150%/320px a word wider than the screen breaks mid-word ("Immigrat/ion");
  `hyphens: auto` would fix that and re-hyphenate headings at 100%, so it is
  not used
- `desktop-header.spec.ts` — the header is one row of controls at 1024, 1280
  and 1440 px (vertical centers of every hit-testable link and button within
  12px; hit-testable, because the collapsed mobile menu keeps a box), and no
  page scrolls sideways at 768, 900 or 1024. Production overflowed by 164px at
  768 and 42px at 900 before #109 (2026-12-07). Between 1024 and 1279 the nav
  links sit in the ☰ menu, by the owner's choice. From 768px up the header's
  call button is FILLED (and so is the home hero's, 2026-12-08, the same
  `--brand-fill`, asserted in 3 locales × 2 themes at 390 and 1440) with `--brand-fill` and shows a phone icon and the
  number (owner, 2026-12-07, after a design review called the outline the
  weakest control on the page; a desktop tel: link can't be tapped, so the
  number must be readable). It trades the ghost's AAA 8.2:1 for AA 5.7:1, and
  the owner was told that first. Its accessible name still starts with
  `header.callLabel`. Other CallButton callers stay ghost. Below 1280 every
  header control (text size, theme, language, menu, call) is at least 44x44
  and on screen — WCAG 2.5.5 AAA; they were 32/40px, sized against a "24px
  AAA minimum" that is really AA (2.5.8). From 1280 they stay compact, by the
  owner's choice (2026-12-07): visible links + 44px tools + the number button
  do not fit the 1,152px row in ANY font (49px over on macOS, off screen in
  CI's Linux WebKit). From 1280 the spec checks every control sits inside the
  header ROW, not just the viewport. Two traps from that change:
  **`scrollWidth` cannot see leftward overflow** (the first 44px build pushed
  "−" off the left edge at 320 and the overflow check passed; the tools strip
  now wraps below 1024px), and **a viewport check cannot see a row overrun**
  that still fits on screen, which is why the 49px went unnoticed on a Mac.
  **The row wraps instead of overflowing** (no `lg:flex-nowrap`): #109 made
  it nowrap, and the site's own A+ control (125%, 150%) then overran it by
  227–463px and scrolled the page sideways up to 387px at 1280 — the control
  built for older patients broke the layout for them, and every test ran at
  100% only. At 100% it is still one row; at 125/150% it becomes two. The
  spec checks all three text sizes at 1024/1280/1440. To keep one row at 100%
  in CI's wide Linux fonts, ≥1280 trims spacing (nav gap and tracking, row
  gap, language-link padding, call padding) and hides the call icon; slack
  measured 2026-12-07 ~90px on macOS, ~40px with a Verdana stand-in for CI

**A known local flake:** under the full suite, `page.goto` occasionally fails
with `net::ERR_ABORTED` against `astro preview` (seen 2026-12-07, 1–3 tests a
run, different ones each time, never when a spec runs alone). It is a network
abort, not an assertion. CI's `retries: 1` hides it, so a red that passes on
retry is this, and a red that repeats is real. Not yet diagnosed.

**On their first run, on 2026-11-30, they found two real defects on production**
that every source- and HTML-reading check had passed, and both were fixed in
the same PR (#104): the sticky call bar's label was `--surface` on
`--brand-fill`, 3.06:1 in dark mode — the practice's primary call to action, on
every page — and is now `--on-brand-fill` (`contrast.test.ts` already checked
that token pair; nothing checked that the component *used* it); and on every
English page at 320px the header's menu button ended 11px past the right edge,
fixed in `Header.astro` by letting the name block shrink and wrap below 360px
(plus one size step). The size step alone passed on a Mac and still overflowed
by 10px in CI, where Linux WebKit's fallback serif is wider: **a layout fix that
depends on font metrics is not a fix.** Wrapping makes it font-independent.

**Pull requests now get CI.** `.github/workflows/ci.yml` runs on every PR to
`main`: typecheck, `npm test`, the build, the build-output tests and Playwright,
with no deploy permissions, and uploads the Playwright report when it fails.
`deploy.yml` runs the same Playwright step after its build-output tests.

**Every test here was verified by making it fail.** A mutation was introduced
for each guarded invariant and the expected test confirmed red before being
restored. This is not ceremony: 15 tests shipped on 2026-08-05 asserting
`serviceCards` labels that no page rendered, so they could never fail, and
"42 tests passing" was quoted as evidence several times before anyone noticed.

## Deployment

Live at **https://shengchangmd.com** via GitHub Pages
(`thirstypig/shengchangmd`, public repo). `.github/workflows/deploy.yml` builds
on push to `main`. DNS is an apex domain on Squarespace nameservers, resolving
to the four GitHub Pages A records; `www` redirects to the apex. The Let's
Encrypt certificate covers both names.

**`main` is protected (2026-12-01).** A GitHub ruleset ("Protect main", repo Settings → Rules) requires a pull request and a green `check` job from `ci.yml` before anything lands on `main`, and blocks force-pushes and deleting the branch. No one can bypass it, admins included: agents act through the owner's own GitHub account, so an admin bypass would be theirs too. In a real emergency, switch the ruleset off in Settings → Rules and back on afterward.

`SITE_URL` in the workflow feeds every canonical URL, sitemap entry, hreflang
link and JSON-LD `@id`. Nothing else should hardcode the domain — pages derive it
via `new URL(path, Astro.site)`.

**The migration from `shengchangmd.bahtzang.com` completed 2026-08-05.** The old
host now 404s. Two things about that day are worth carrying forward:

- The custom domain is a **repository setting**, not `public/CNAME`. Setting it
  through the web UI also flipped the Pages `build_type` from `workflow` to
  `legacy`, which started a Jekyll build that failed on every push while the
  site survived on the last `actions/deploy-pages` artifact. If Pages starts
  behaving oddly, check `gh api repos/thirstypig/shengchangmd/pages` first.
- `SITE_URL` was not moved at the same time, so for several hours every
  canonical URL, sitemap entry and JSON-LD `@id` named a host that 404s.
  `scripts/verify-build.mjs` now fails the build if any page references the
  retired host.

History and the 2026-08-01 outage:
[`docs/runbooks/domain-migration-to-shengchangmd-com.md`](docs/runbooks/domain-migration-to-shengchangmd-com.md).

**Indexing is ON as of 2026-08-05**, via `ALLOW_INDEXING: "true"` in the
workflow. It drives both the robots meta tag and `src/pages/robots.txt.ts`, so
the two cannot disagree. Unreviewed locales stay `noindex` regardless, driven by
`reviewed` in `locales.ts` — which also decides sitemap membership, so a page
can never be listed and de-indexed at once. **All three locales are
`reviewed: true` and indexable** — the Chinese ones since 2026-09-22 (`842a005`),
verified on production 2026-10-15: no `noindex` meta on Chinese pages, 13 URLs
per Chinese locale in the sitemap.

**Indexable is not indexed, and only Search Console can tell them apart.** The
first read of Search Console, 2026-10-15, found **one page in Google's index —
the home page — and zero excluded**: Google had never discovered the other 40.
The submitted `/sitemap-index.xml` read "Success", but its child
`/sitemap-0.xml` read "Couldn't fetch" and was never retried, although the live
file was valid. Every check in this repo was green throughout, because they all
assert what the site *permits* (robots meta, robots.txt, sitemap membership),
and none can see what Google *did*. On 2026-10-16 the child sitemap was
submitted directly and indexing requested for seven key pages (log in todo
010). That produced no crawl. The same resubmit and requests were repeated
on 2026-12-05, and **those did**: Crawl Stats (Settings → Crawl stats → HTML),
read 2026-12-07, shows Googlebot had fetched only `/` in 90 days (9/23, 10/9),
then fetched all seven requested pages on the morning of 12-05 and found both
articles by link that evening, all 200 OK. **Read Crawl Stats, not the Pages
report, to judge a crawl request**: the Pages report lags by days, and reading
it hours after the 12-05 requests is how this file came to say they "did
nothing". Crawled is not indexed: recheck the Pages report around 2026-12-19.
Do not resubmit or re-request a third time; if the pages were crawled and still
not indexed, the next lever is outside links (the Google Business Profile
website field, owner). Until the Pages report shows more than one page indexed,
treat every "live in Google" statement about a page other than `/` as
unverified.

**The owner indexed them ahead of Dr. Chang's read** ("just publish Chinese and
English now", 2026-09-22), reversing his own 2026-09-14 decision to wait. The
Chinese copy is machine-assisted Taiwan Mandarin, checked by this repo's guards
but not yet by a fluent reader, so Dr. Chang's corrections — whenever he gets to
them, offline and at the owner's arrangement — land on live, indexable pages. Do
not flip the flag back and do not re-ask. Un-indexing is far slower than
indexing, which is now the reason to get Chinese copy right *before* merging:
nothing downstream holds it back.

## Status file

STATUS.md is read by Jimmy's claude.ai assistant as the source of truth. Whenever a change affects scope, stack, hosting, URLs, shipped features, open bugs, or next phases, update STATUS.md and its Last updated date in the SAME commit.

## Status handoff

At the end of every session where anything changed (code, decisions, or plans), update STATUS.md: bump Last updated, rewrite the TL;DR, move finished items to Shipped recently, and refresh In progress / Next up / Needs Jimmy. Commit it with the session's other changes and push. Never put secrets, API keys, env values, passwords, or client/patient personal details in STATUS.md. Assume this file is public.

## Vibe Coding Playbook (added 2026-11-30)

Everything above this heading is authoritative and unchanged. These sections
add to it. Where a playbook rule conflicts with a project rule above, the
project rule wins, and a "Project rule above takes precedence" note says why.

### Project

- Astro 5 static site, Tailwind v4 via `@tailwindcss/vite`, TypeScript,
  trilingual (`en`, `zh-hant`, `zh-hans`). No server and no database. Deployed
  to GitHub Pages by `.github/workflows/deploy.yml`.
- Run: `npm install`, then `npm run dev` (http://localhost:3120).
- Build as CI does: `ALLOW_INDEXING=true npm run build` (postbuild runs
  `verify-css` and `verify-build`). Plain `npm run build` fails locally by
  design; see Setup above.
- Tests: `npx tsc --noEmit`, then `npm test` (vitest). `internal-links-exist`
  needs `dist/`; run it after a build with `REQUIRE_DIST=1`.
- Browser tests: `@playwright/test` (Chromium and WebKit) since PR #104, run by
  `ci.yml` on pull requests and by `deploy.yml` before upload, so a red test
  blocks the deploy. See the Playwright section above.

### Communication rules

- End every task with a summary of 5 lines or fewer: what changed, what was
  tested and how, what is NOT tested, risks, and decisions needed from me.
  - Project rule above takes precedence: "Reporting: be brutally honest". The
    summary leads with what is broken, missing or unverified, and never restates
    a tool's or subagent's success claim as fact.
- Don't dump long logs or full files unless I ask.
- When you need my input, ALWAYS use the AskUserQuestion tool. Never ask
  open-ended questions in chat.
  - Project rule above takes precedence where it says not to ask: items marked
    "do not re-raise" or "do not re-ask" (the Ph.D., the I-693 specifics, the
    ABP wording, Dr. Chang's review, external listings, indexing) stay closed.
- Before any non-trivial change, state your assumptions in one line. Ask first
  if a wrong guess would waste real time.
- Start bigger tasks in plan mode.

### Testing rules

- Before building a feature, turn each acceptance criterion in the spec into a
  test, and show me the test list first.
- Tests must fail before the feature exists and pass after it's built. (This
  matches "Every test here was verified by making it fail" above.)
- Never edit a test just to make it pass without telling me why.
- Every user-facing feature or page change needs a Playwright check of its main
  flow, in both themes and in all three locales where the page exists.
  - Project rule above takes precedence: "Deliberately narrow. Every test
    prevents a regression that has actually happened here." Add an automated
    Playwright spec when the flow can regress; otherwise a manual browser pass,
    reported as such and not as an automated test.
- Run the full test suite (`npx tsc --noEmit`, `npm test`,
  `ALLOW_INDEXING=true npm run build`) and show me the results before saying a
  task is done.

### Architecture rules

Adapted for Astro, a file-routed framework. See `docs/decisions.md`.

- Route files stay where Astro's router needs them, under `src/pages/` and its
  `zh-hant/` and `zh-hans/` forks. **Never move a route file** to satisfy a
  module rule. Route files stay thin.
- Feature logic lives in `src/features/<name>/` or in components
  (`src/components/`) and data modules (`src/data/`), with its own tests under
  `tests/`.
- Never import from another feature's internals, only from its public
  `index.ts`.
- Shared code goes in the existing shared places: `src/components/`,
  `src/layouts/`, `src/data/practice.ts`, `src/i18n/locales.ts`.
  - Project rule above takes precedence: a feature module must never hold its
    own copy of a practice fact or its own translation map. Facts stay in
    `practice.ts` and copy stays in `locales.ts` ("Do not start a second one").
- Ask me before changing anything outside the current feature.
- New features get a new module, not more code added to an existing one.

### Workflow rules

- Commit after every working step with a clear message.
  - Project rule above takes precedence: commits go on a feature branch and
    reach `main` only through a PR. Never commit or push to `main` directly.
- Before finishing, list the files you touched and what else could be affected.
  For copy, that includes the other two locales and `JsonLd.astro`.
- Never put secrets in code. Use `.env`, and make sure it's in `.gitignore`
  (it is). `SCHEDULE_PASSPHRASE` is read from the environment only.
- Add logging to new features.
  - This is a static site with no server, so there is no runtime log to write
    to. "Logging" here means build-time output from `scripts/verify-*.mjs` and
    test failures. Do not add client-side `console` calls or a third-party
    error reporter without asking; see `docs/setup-plan.md`.
- Read `docs/decisions.md` before changing architecture, and add a line for each
  new decision.

### Second-opinion review

- When I ask for a review, review as if you didn't write the code. Report only
  bugs, security holes, or data-loss risks, each tied to a spec requirement or a
  failing test. No style nitpicks.
  - On this site a wrong or invented fact, an English string on a Chinese page,
    or a theme-contrast failure counts as a bug.
- External reviewers (like Codex) are read-only. Only Claude Code edits code.

### Lessons learned

- 2026-11-30: Asked an open-ended question in chat instead of using AskUserQuestion. Every question goes through the tool.
