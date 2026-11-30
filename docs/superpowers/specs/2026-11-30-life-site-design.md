# life.shengchangmd.com: a personal site for Dr. Sheng Chang

**Status:** design, awaiting Jimmy's approval. Nothing built.
**Date:** 2026-11-30
**Decided by:** Jimmy (owner), in conversation. Items marked *(builder's call)* or *(my call)* are proposals, not his decisions.

## Intent

The practice site, shengchangmd.com, exists for patients: hours, phone, insurance, services. Over time, the About page also became the home of Dr. Chang's life outside medicine: two Arcadia City Council terms, the 2003 mayoralty, a 22-photo recognition strip and two gala videos. Those don't serve a patient deciding whether to book, and they have no room to grow.

Min Mey Chang, his wife, already has a family-published legacy site, minmeychang.com. Jimmy wants the same for Dr. Chang: a record of his life and civic work, separate from the practice and linked from it. **Legacy comes first.** A section on his current activities is planned but **out of v1**: none of its content has been supplied, and none may be invented.

**Success:** a visitor on the practice About page finds one clear link to "his life and civic work". That link leads to a site that tells his story properly, in English and Traditional Chinese, and every fact on it traces to a source. The practice site gets shorter and stays focused on patients.

## Goals

1. A new static site at `life.shengchangmd.com`, in English and Traditional Chinese at full parity.
2. Its structure is copied from the minmeychang repo, and its look is a sibling of that site, with Dr. Chang's own chop seal and `--seal` color.
3. The civic content **moves** from the practice About page to the new site, so each fact has exactly one home.
4. The 83-photo family gallery moves from the practice site to the new site and becomes a **public, listed, indexed** page. That happens only after a privacy re-review (see Constraints).
5. The two spouses' sites link to each other.

## Non-goals (v1)

- **The "Today" / current-activities section.** It is deferred until Jimmy or Dr. Chang supplies the content. No placeholder page ships.
- Simplified Chinese. The practice site is trilingual, but this site is not. See "Chinese-locale handoff" below for zh-hans readers.
- Any change to the practice site other than slimming the About pages, moving the gallery, and adding the link out.
- Any medical content: no services, insurance, or clinic JSON-LD.

## Anti-goals (failure even if it "works")

- **A fact stored on both sites.** This repo's CLAUDE.md records six incidents of duplicated facts drifting apart. If the practice About page and the life site both narrate the council terms, the first correction will reach only one of them.
- **Any link to the Arcadia History Collection's search results.** Its 57-record run includes the 2003 embezzlement accusation, which has no recorded outcome, and the 1994 election suit. Link individual permalinks only. A civic-legacy site is exactly where someone will be tempted to link the search, so this has to carry over as a rule and, where possible, as a test.
- **Taking name-search traffic away from patients.** Today, practically all of the practice site's Google clicks come from searches for his name (Search Console, 2026-10-15). If the life site outranks the practice for "Sheng Chang" and has no obvious route to the phone number, patients get lost. The life site's header or footer must link back to the practice prominently.
- **An invented fact,** whether a date, a title, an award or a Chinese rendering. The same rule applies here as on the practice site.
- **A published image carrying EXIF/GPS.** This already happened once: 90 images on the practice site carried the doctor's home address.

## Constraints

- **The repo will be public.** GitHub Free cannot serve Pages from a private repo, as already noted in CLAUDE.md under Photographs. So the following carry over unchanged:
  - The originals stay in a gitignored folder. Today that folder is `_Sheng Chang Photos/` and `src-photos/` in the shengchangmd repo. The builder decides whether to reference them from there or move them, but they must stay gitignored wherever they live.
  - Unverified facts live in a gitignored `facts.pending.ts`, as minmeychang does it.
  - `scripts/prepare-photo-assets.sh` comes along with its four-file `BLOCKED` list, and EXIF stripping on export. **Never remove a BLOCKED entry** without a fresh privacy review.
  - The image-metadata test (no EXIF GPS) comes along. So does the rule about `sips -r` rotations: reset EXIF Orientation, and check in a real browser.
- **The gallery privacy re-review gates the listed gallery page, and only that page.** The 83 photos were cleared for an *unlisted, noindex* page. That review blocked four documents and stripped GPS. It never asked whether the people pictured, other than Dr. and Mrs. Chang, were fine with being findable in Google image search. Before the gallery page is indexed or linked:
  1. List every photo that shows an identifiable person other than Dr. and Mrs. Chang, marking children explicitly.
  2. Jimmy signs off on that list (keep, crop, or drop each one).
  3. Until he signs off, the gallery ships `noindex`, unlinked and out of the sitemap, exactly as it is today. The rest of the site does not wait for this.
- **Arcadia archive items** need per-item permission. Three photos are covered: the library groundbreaking and the two council-chamber photos. Jimmy confirmed on 2026-11-30 that the library's permission extends to the life site **on condition that the photos are attributed to the library**. Each of the three therefore carries a visible caption credit in both locales, for example "Courtesy of the Arcadia Public Library, Arcadia History Collection" / 「亞凱迪亞公共圖書館提供（Arcadia History Collection）」. The watermark alone is not relied on. A test asserts the credit is present for each. The c.1996 portrait and every other item remain uncovered.
- **"First" wording:** "first Chinese-American" council member (1994) and mayor (2003), per *Arcadia Weekly*. The life site does **not** say "first Asian American", even though two 2026 papers (World Journal, Sing Tao) use 首位亞裔. Jimmy, 2026-11-30.
- **Facts shared with minmeychang.com:** the council terms, the 2003 mayoralty, the 1982 Arcadia Chinese Association co-founding, the 2026 joint award and the two gala videos. **Both sites keep their own copy** (Jimmy, 2026-11-30, choosing this over a single owner, knowing the drift risk). The mitigation:
  - each copy's `source` names the other site;
  - wording and dates must match exactly;
  - minmeychang's `sheng-chang-mayor` currently cites "shengchangmd.com About page" for the term years, and step 6 removes that content, so the minmeychang PR must re-point that citation to the life site (or to the Arcadia Weekly permalinks directly) **before** step 6 merges.
- **Facts come from source.** The life site's facts are re-sourced into its own `facts.ts` with minmeychang's tiers:
  - `confirmed`: a document is on file, and `source` names it first.
  - `family`: Dr. Chang's or the owner's dated word.
  - `unverified`: does not render.

  Existing provenance comes from shengchangmd's CLAUDE.md and memory: the Arcadia Weekly firsts, the Chamber plaques that corroborate the 1994–98 and 2000–04 terms and the Apr–Jul 2003 mayoralty, the owner's bio, and the 1979 license date. The Ph.D. stays exactly as it is on the practice site (asserted, institution unknown), or it stays off the life site. Never expand it.
- **American English** in English copy. **Taiwan-usage Traditional Chinese** in zh-Hant. Both the minmeychang and shengchangmd guards apply.
- Chinese name: 張勝雄 (confirmed 2026-07-29).

## Approaches considered

| | Approach | Trade-off | Outcome |
|---|---|---|---|
| A | **Copy the minmeychang repo, replace the content, restyle with his seal** | It has the fact tiers, photo archive and local editor, timeline, share-preview pages, en/zh-Hant guards and PR CI. Her subject-specific pages (school, Hsi Lai, calligraphy) have to be stripped. It runs Astro 7, while the practice site runs Astro 5, which is fine in a separate repo. | **Chosen** by Jimmy |
| B | Build from the shengchangmd codebase | Visually continuous with the practice. But it is trilingual and full of medical-specific guards (insurance qualifier, article review gate, clinic JSON-LD) that would all need removing, and it has no archive editor or fact tiers. | Rejected |
| C | Fresh build borrowing pieces from both | Cleanest result, most work. Only justified if neither structure fits, and A fits. | Rejected |

**Look:** a sibling of minmeychang.com (same layout family), not an extension of the practice site. The two family sites read as a pair, distinct from the clinic. Chosen by Jimmy.

## What gets built

### 1. New repo `thirstypig/sheng-chang-life` *(name is my call)*

Copy minmeychang's structure, then strip it to the pages below. Proposed page set *(my call, adjust freely)*. Each page exists in both `/` and `/zh-hant/`:

| Page | Content | Source of content |
|---|---|---|
| Home | His chop seal, name in both scripts, a one-line story, a few headline figures (e.g. "1994: first Chinese-American on the Arcadia City Council") | Moved from the practice About page |
| Story | Narrative biography: NTU medical degree, Alabama pathology residency, moving to California in 1979, family medicine, civic life | Owner's bio, already sourced in practice.ts and CLAUDE.md |
| Timeline | Dated entries: 1973 residency end, 1979 license, 1982 ACA co-founded with Min Mey, 1994–98 and 2000–04 council, Apr–Jul 2003 mayor, 1995 library groundbreaking… | Existing sourced facts only |
| Recognition | The 22-photo recognition strip with lightbox, moved from the practice About page | `public/images/recognition/` |
| Videos | The two 2026-09-26 Chinese American Museum gala videos, as thumbnail links (not embeds) | Moved from the practice About page |
| Family | The 83-photo gallery, moved from `/family-photos-2026/`. Listed and indexed **only after the re-review** | `public/images/gallery/` |

Not in v1: Today, Talks/Press (only if sources exist; Chinese press is known to be near-absent), Archive editor content beyond the above.

- **Photos are archive items** *(my call, 2026-11-30)*. The 22 recognition photos and the 83 gallery photos become entries in minmeychang's `archive.ts` model, so its local editor (`npm run admin`) works on them out of the box. The `BLOCKED` list and EXIF stripping from `prepare-photo-assets.sh` are ported into that repo's ingest pipeline. They are not dropped. This **supersedes** the approved-but-unbuilt `docs/superpowers/specs/2026-08-26-recognition-photo-admin-page-design.md`, which assumed the strip would stay in shengchangmd. Mark that spec superseded.
- **Chop seal and color:** reuse the practice site's alpha-mask chop technique (`chop-mask.png` painted with `--seal`), so one file serves both themes. Never use a per-theme PNG pair.
- **Spouse cross-link:** the life site links minmeychang.com near the Arcadia Chinese Association (1982, co-founded). minmeychang.com gets a reciprocal link in a separate small PR on its repo. **Coordinate with the other session currently working there** (branch `test/playwright-e2e`).
- **Link back to the practice:** a persistent "Dr. Chang's medical practice →" link in the header or footer, with the phone number available within one click.

### 2. DNS and hosting

- GitHub Pages from the new repo, with custom domain `life.shengchangmd.com`, set as a **repository setting** (not via `public/CNAME`). After setting it, confirm `build_type` is still `workflow`, because the UI flipped it to `legacy` once before.
- One `CNAME` record at Squarespace: `life` pointing to `thirstypig.github.io`. This is a change to Jimmy's DNS, so it needs his explicit go when it happens.
- `SITE_URL=https://life.shengchangmd.com` in the deploy workflow. Indexing is controlled by the same `ALLOW_INDEXING` pattern as both existing sites.

### 3. Practice-site changes (shengchangmd)

- **About pages (en, zh-hant, zh-hans) are slimmed** to:
  - portrait
  - Professional Background
  - the Credentials section (degree, languages, license, board certifications)
  - a short civic paragraph, two or three sentences: council member 1994–98 and 2000–04, first Chinese-American mayor of Arcadia in 2003
  - one prominent link: "His life and civic work →"
  - the existing "Schedule Your Appointment" call to action

  The Community & Public Service narrative, the `VideoLinks` block and the `PhotoGallery` recognition strip are removed.
- **The short civic paragraph is the one deliberate overlap.** It is kept because a patient-facing summary is worth having. It must be generated from data rather than written as prose in two repos, or it becomes the duplicated-fact defect. *Builder's call* on how; the minimum is a single comment on each side naming the other as the place the fact also appears.
- **Delete moved assets** from `public/images/recognition/` and `public/images/gallery/` once the life site serves them, together with `family-photos-2026.astro`, `galleryPhotos.ts`, and the now-unused `communityPhotos.*` and `videos.*` keys in `locales.ts`. `source-integrity` fails on locale keys with no consumer, which helps here. Adjust `gallery-unlisted.test.ts` and the sitemap filter in `astro.config.mjs`.
- **Old URLs:** `/family-photos-2026/` was unlisted, so no inbound links are expected. GitHub Pages has no server redirects, so leave a minimal `noindex` page at that path that links to the new gallery *(my call)*. The page can be removed after a few months.
- **Chinese-locale handoff:** the zh-hans About page's link out goes to the life site's `/zh-hant/` pages, labeled as Traditional Chinese (繁體中文). There are no zh-hans pages on the life site. The link text must say so, rather than silently switching script.
- Update CLAUDE.md and STATUS.md in the same PR. Many CLAUDE.md passages describe the recognition strip and gallery as living in this repo.

### 4. Tests to carry or add (the playbook requires tests first)

- From minmeychang: fact-tier rendering (unverified never renders), font coverage for new characters, doc links, spelling, and Taiwan usage.
- From shengchangmd: image metadata (no GPS), CSS-referenced assets, the BLOCKED-list assertion, and internal links exist (run post-build with `REQUIRE_DIST=1`).
- **New:** no outbound link to `arcadiahistory.andornot.net` may contain a search-results path or query string. Only item permalinks are allowed.
- **New:** every page links back to shengchangmd.com.
- **New:** each Arcadia History Collection photo renders a library credit in both locales.
- **New:** the gallery page is `noindex` and absent from the sitemap unless a single explicit flag (set after Jimmy's sign-off) says otherwise.
- **Playwright** (this site doubles as the testing-plan pilot pattern): language switch, theme toggle, recognition lightbox open/close/keyboard, the link back to the practice, and the share link.

## Order of work *(builder's call, suggested)*

1. Create the new repo from minmeychang and strip it to a building, empty en/zh-Hant shell with CI green.
2. Port the facts and content, then publish the site with indexing OFF.
3. Add DNS and the domain. Verify HTTPS on `life.shengchangmd.com`.
4. Run the gallery privacy re-review. Jimmy signs off.
5. Turn indexing ON for the life site.
6. Slim the practice About pages, delete the moved assets, and add the links, in one PR on shengchangmd. **Only after step 5**, so the moved content is never offline.
7. Add the reciprocal link on minmeychang.com, and re-point `sheng-chang-mayor`'s citation. The citation change must land **before** step 6 merges.

**Independent of all of the above:** the practice site's About page shows the same three Arcadia photos today with **no** library credit in any locale (checked 2026-11-30). If attribution is a condition of the permission, that is a live gap, fixable now in a small trilingual PR.

## Left to the builder

The repo name, exact page names and order, the visual details within "sibling of minmeychang", how the shared civic paragraph is generated, the copy of the headline figures (sourced facts only), and whether Recognition and Family are separate pages or one.

## Open items Jimmy holds

- The gallery re-review sign-off (step 4).
- The DNS change at Squarespace (step 3).
- Content for the deferred "Today" section, whenever it arrives.
