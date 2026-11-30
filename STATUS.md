# STATUS — shengchangmd
Last updated: 2026-11-30
TL;DR: The practice site is live in three languages, and four pull requests are waiting for your review: a docs sync, the new playbook rules, the plan for Dr. Chang's personal site, and a library credit on three archive photos. Next is merging those, then checking whether Google has indexed more than the home page.

## What it is
Trilingual (English, Traditional Chinese, Simplified Chinese) static website for the family medicine practice of Sheng Chang, M.D., in San Gabriel, CA. A real practice site: facts come only from `src/data/practice.ts`. Owner priority (todo 010): immigration medical exams (Form I-693) first, new patients of any kind second.

## Stack & hosting
- Astro 5, Tailwind CSS 4, TypeScript, Vitest; `@astrojs/sitemap`.
- GitHub Pages via `.github/workflows/deploy.yml` on push to `main`. Custom domain via `CNAME`. No analytics on the site.

## URLs
- Live: https://shengchangmd.com
- Repo: https://github.com/thirstypig/shengchangmd

## Shipped recently
- 2026-11-12: I-693 exams stated as available for children too, the one exception to the under-18 limit; ABFM most recent certification corrected 2026 to 2020 (both per Dr. Chang).
- 2026-10-15: CI runs build-output tests after the build (todo 013).
- 2026-10-15: Trilingual 404 page; clickable new-patients badge; home hero rewritten as a direct answer; structured-data vocabulary fixes.
- 2026-10-15: Two 2026 gala videos on the About page.
- 2026-09-28: 2026 Lifetime Achievement Award on the About page (PR #85).
- 2026-09-23: Google Search Console verified. Bing Webmaster Tools imported (date unknown).
- 2026-09-23: Privacy fixes: GPS/EXIF/IPTC/XMP metadata stripped from all published images; real `/privacy/` and `/accessibility/` content.
- 2026-09-22: Articles section: index, method page, two sourced I-693 articles, AI-drafting disclosure. Encrypted, unlisted editorial schedule with twelve drafts.
- 2026-09-22: Chinese pages set indexable; Chinese SEO titles/descriptions and Chinese-name header wordmark (from 2026-09-14). Nav trimmed to five links; footer expanded to a full site map.
- 2026-09-22: Form I-693 page in three locales with FAQ and structured data (PR #67).

## In progress
- PR #100 (setup/playbook): adds the Vibe Coding Playbook rules to CLAUDE.md, plus `docs/decisions.md`, a spec template and `docs/setup-plan.md`. Docs only; awaiting Jimmy's review. Tests passed (290); the full build was not run for it.
- PR #99: docs sync after the I-693 children / ABFM fix. It also edits STATUS.md, so expect a small conflict with this file when both merge.
- PR #101: design and implementation plan for life.shengchangmd.com, a planned personal site for Dr. Chang, built from the minmeychang site's structure, legacy content first. Nothing is built.
- PR #102: visible Arcadia Public Library credit on the three Arcadia History Collection photos, a condition of the library's permission. Adds two new Chinese strings for Dr. Chang's read.
- SEO/GEO strategy (todo 010): workstreams C (direct answers/consistency), D (city pages) and E (Chinese channels) not all shipped or declined.
- Multilingual blog (todo 011): acceptance criteria still open.

## Open issues / blockers
- Google index: on 2026-10-15 Search Console showed only the home page indexed; the child sitemap read "Couldn't fetch". Resubmitted and indexing requested 2026-10-16; the recheck (due ~2026-10-23) has not happened.
- No minimum age is published for children's I-693 exams; none was ever given.
- Scaffold-era values in `practice.ts` (NPI, school, 1967, ABFM 1978) should each be checked against an owner confirmation; the scaffold's ABFM "2026" turned out to be invented.
- README still says both Chinese locales are `noindex`, contradicting the 2026-09-22 change.
- Third-party listings contradict site facts (todo 009); owner handles offline.
- Two exposures remain in public git history; owner accepted the risk (todo 012).
- Chinese share card missing (`og-image.png` is English-only); hero photographs missing (owner sourcing).
- Chinese copy is live but not yet read by a fluent reviewer.

## Next up
1. Review and merge PRs #99 to #102.
2. Confirm Google indexing beyond the home page; read Search Console performance about two weeks after.
3. Build life.shengchangmd.com per PR #101 (supersedes the unbuilt recognition-photo admin page spec).
4. Workstream D (city pages, Arcadia only), on hold until indexing is confirmed.
5. Blog spec and first owner-reviewed post (todo 011).
6. Deferred: Spanish/Vietnamese pages (needs a fluent reviewer), attorney referral page.

## Recent decisions
- 2026-11-30: Life site is a separate repo, legacy first; the practice About page is slimmed only after it is live. Why: the civic content doesn't serve a patient deciding whether to book, and has no room to grow on the practice site.
- 2026-11-30: The 83-photo gallery gets listed publicly only after a privacy re-review of the people in it. Why: the earlier review cleared the photos for an unlisted page only, and never asked whether the other people pictured are fine being findable in Google.
- 2026-11-30: Playbook rules added, with existing project rules taking precedence. Why: unknown beyond the PR text; the PR keeps this site's stricter rules where they conflict.
- 2026-10-16: Wikidata item and `llms.txt` declined. Why: owner decision (todo 010).
- 2026-09-23: Listings, Google Business Profile and Chinese directories moved to owner, offline. Why: owner decision; unknown beyond that.
- 2026-09-22: Chinese pages indexed ahead of Dr. Chang's review. Why: owner said "just publish Chinese and English now".
- 2026-09-22: Articles publish with no physician-review claim until a review date exists. Why: never claim a review that hasn't happened.
- 2026-09-21: I-693 fee, labs and turnaround stay unpublished. Why: owner prefers patients call.
- 2026-09-12: PORTS.md retired; MASTER-PORTS.md no longer published. Why: unknown.

## Needs Jimmy
- Review and merge PRs #99, #100, #101 and #102.
- Google Search Console indexing recheck, overdue since ~2026-10-23.
- Ask Dr. Chang for a minimum age for children's I-693 exams, if there is one.
- The gallery privacy re-review, when the life site reaches that step.
