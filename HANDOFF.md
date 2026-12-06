# Sika (formerly GMC, "Places nearby"): handoff (2026-11-27)

Places finder for visitors to Uganda / East Africa. Next.js 16 (pages router), React 19, Chakra UI 2,
Leaflet, OpenStreetMap data. No Google Maps. Repo: https://github.com/LakuBoy/Sika

## Run
- `npm run dev -- -p 3100`, then http://localhost:3100
- `npm test` (40 tests passed on 2026-12-01), `npm run typecheck`, `npm run build`

## Done
- OpenStreetMap rebuild (replaced Google Maps and the shut-down RapidAPI service).
- Phase A: theme, dark mode, mobile bottom sheet, clustered pins, `/place/[slug]` pages.
- Fix for "place service is busy" on zoomed-in maps.
- Phase B: open-now status (Kampala time), filter chips, UGX/USD prices (`/api/rates`), provider layer.
  UI checked in headless Chrome at desktop size only; the Phase B screens were not checked at phone size.
- Foursquare spike: not worth using, see `docs/foursquare-spike.md`.

## Phase C (CLOSED on 2026-12-01; all of it is in main, commit 2265bf6). Next: Phase D.
On 2026-12-01 the owner agreed to move email sign-in for the live site to Phase F.
The plan's Playwright test for Phase C was not written; Phase F end-to-end tests cover this.
Built and tested on 2026-11-27: tables (`db/schema.sql`, `npm run db:migrate`, already run), sign-in
(NextAuth 4; v5 is still beta), saved places, reviews with reporting, "still open" confirmations,
local-facts voting and filters, account page with deletion, Zod checks and rate limits on the new routes.
Also fixed: opening hours containing `PH` (public holidays) now show a status from the weekly hours.
- Tests: 27 unit tests pass. A one-off API test with temporary accounts and a headless Chrome check at
  phone and desktop size passed; those scripts are not in the repo.
- Email sign-in prints the link to the server log in development and is off in production.
  `nodemailer` is deliberately not installed (npm audit reported high-severity issues).
- Connections to Neon from this machine sometimes fail; `lib/server/db.js` retries only when the
  connection was never made.

Further Phase C notes:
- Google sign-in works locally: on 2026-11-27 the owner tested sign-in, saving a place, seeing it on
  the account page, and signing out and back in. The keys are in `.env.local` (origin
  `http://localhost:3100`, redirect `http://localhost:3100/api/auth/callback/google`). For launch, add the
  live origin and redirect to the Google client, set the variables on the host and publish the consent screen.
- Review photos: in main. Vercel Blob public store, up to 3 per review,
  cleaned on the server with `sharp`, report and remove controls, files deleted with the review or account.
  On 2026-11-30: 32 unit tests and the build passed, a 29-check upload test against the real store passed, and a
  headless Chrome check at phone and desktop size passed (scripts not in the repo). Not yet tried with a real
  phone photo. The two new tables are already created. `package.json` overrides the old `zod` inside
  `@vercel/cli-config` to clear an audit warning.
- Admin screen `/admin` (in main): remove or keep reported reviews and photos, plus cleanup
  of unused photo files over an hour old (covers uploads that race a review or account deletion). Only for
  `ADMIN_EMAILS` in `.env.local` (and on the host). On 2026-11-30: 34 unit tests, the build and a 24-check test
  with temporary accounts passed. Cleanup deletion of real old files is covered only by the unit test.
  Removing content does not block its author. Before launch, give the live database its own Blob store: cleanup
  run against one database would delete files that only another database uses.
- Privacy page `/privacy` (in main, commit 873e9a3). The owner reported on 2026-11-30 that the Google sign-in checks passed after the token change, linked from the list, place page and other pages.
  It shows "Draft" until `NEXT_PUBLIC_OPERATOR_NAME` and `NEXT_PUBLIC_PRIVACY_EMAIL` are set. Not legally reviewed.
  Open points: check Uganda's data protection law (Data Protection and Privacy Act, 2019) with someone qualified;
  decide a minimum age; Google tokens are no longer saved and the saved ones were cleared (2026-11-30); old sign-in and rate-limit
  records are not purged on a schedule; add the host to the page once chosen.
- Star rating hint added under "Post review". The owner tested a photo by hand and reported it works.
- TypeScript migration: done on 2026-12-01. Commit 2265bf6 is in main and pushed.
  Strict mode, TypeScript 6; shared shapes in `lib/types.ts`; `npm run typecheck`. `jsconfig.json` removed.
  Paths in the notes above that end in `.js`/`.jsx` are now `.ts`/`.tsx`. With types removed, 58 files matched
  the old code and 7 differed only in import paths, two explicit `getTime()` calls and the place page's server
  function form. Passed: type check, 40 tests, build, audit 0, the 51-check lists test, the 24-check photo and
  admin test and a new 18-check home map test (one-off scripts, not in the repo). One lists check failed once
  because the test asked the server before a removal finished (shown by slowing the request); the test now waits.
  Seen on the 1280px home screen, not caused by this: "Attractions" chip cut off, sideways scrollbar under list.
- Lists and detail ratings: built on 2026-12-01. The owner tested them and reported everything works. Commit
  cd8a58c is in main and pushed. Private lists (up to 20) of saved places; removing a saved place warns, then takes it off its lists.
  Optional service, food, value and cleanliness ratings (no food rating for attractions; the server does not check
  the place type). The database update has been run. 40 unit tests, the build and a 51-check test with temporary
  accounts (API plus headless Chrome, phone and desktop, dark mode) passed; npm audit found 0 issues. The place
  page action buttons now wrap, because "Add to list" was off screen on phones. Privacy page updated.
  Not checked: the panel on the home map, light mode, keyboard-only use, a real phone.

## Cleanup before Phase D (2026-12-01)
- Deleted the merged branches (local and GitHub): phase-c-accounts 528beaf, review-photos cbca10a,
  privacy-page 873e9a3, lists-ratings cd8a58c, typescript 2265bf6. All are part of main.
- Layout fix: commit 788349c, in main and pushed (branch `layout-fix` since deleted): header buttons move to a
  second row when they do not fit, and long food labels wrap (cards and place view). Checked at 375 to 1920 px.
  On phones the category row still swipes sideways, as before.
- Still for the owner: the Owner to-dos below. `gmc-env-backup.txt` was deleted at the owner's request.

## Phase D (CLOSED on 2026-12-03, in main at commit 937693e). Next: Phase E.
Moved to F: hosted AI connection (Claude Haiku 5.5) and odd planner suggestions. Review summaries wait until
places have at least three written reviews.
- Ask (plain-language search): commit 0eecf3e, in main and pushed (branch `ask-search` not deleted yet). `layout-fix` was deleted.
  Model only fills filters (`lib/ai`, Ollama qwen3.5:9b in development); code matches and ranks (`lib/ask.ts`).
  Unknown details are shown as "Not confirmed", known mismatches left out. Off in production unless AI_PROVIDER is set.
  New table ask_events (migration run). Passed: type check, 55 tests, build, 36-check Ask test with a stand-in AI,
  18-check home map test, and 12 sentences through the real model (20-45 s each; run before the last two small
  fixes to the "cannot check" list, which unit tests cover). Screens not yet tried with the real model.
- Owner agreed: Claude Haiku 5.5 for the live site, added later (needs an API key, spend cap, privacy page update,
  and its own test on the same sentences).
- Trip planner `/plan`: built on 2026-12-03. The owner tested the plan, stop changes and the copied link. Commit 937693e is in main
  and pushed. Branches `ask-search` and `trip-planner` are merged but not deleted.
  AI reads area and interests; days are counted and built by code (`lib/trip.ts`); up to 3 days; straight-line
  distances; share link holds only date and place ids. Passed: type check, 69 tests, build, 27 planner checks and
  36 Ask checks with a stand-in AI, 18 home checks, 4 real-model requests. Also fixed for Ask: a town is now
  preferred to the district of the same name. Known limits: map labels can be poor (a Jinja plan offered
  "National Unity Platform" as an attraction), few sights outside Kampala, animal exhibits still show on the main map.
- Review summaries not built (only 1 review existed).
- Open question: .env.local was last changed 2026-11-30 and still connects, so check the Neon reset took effect.

## Later phases
- D: provider-neutral AI (Ollama in development, Claude API with a spend cap in production):
  natural-language search, review summaries, trip planner limited to real place ids.
- E: PWA/offline, low-data mode, English, Swahili, Luganda, Arabic (right-to-left); native-speaker review.
- F: CI, end-to-end tests, monitoring, privacy page, Vercel deploy, spend caps, and email sign-in for the live
  site (a sending service such as Resend, with send limits; update the privacy page with it). Also the hosted AI
  connection (key, spend cap, privacy page, test) and fixing odd planner suggestions.

Full approved plan (on this machine):
`C:\Users\khati\.claude\plans\commit-and-push-to-modular-quiche-of-43df5533-2ccc-4839-93ab-41a437f5b1bf.md`

## Owner to-dos
- Revoke the old Google Maps and RapidAPI keys (still in git history).
- Consider resetting the Neon password and revoking the Foursquare key (both were shared in chat).

## Notes
- Never commit `.env.local` or print its values.
- Public Overpass servers often time out; the code falls back to Nominatim.
- Commit and push only when the owner asks.

## Rename to Sika (2026-12-05)
- Code changes and a README "Fly mode" section: commit 6bbe146, in main and pushed. The merged branches ask-search, trip-planner and rename-sika were deleted. Type check, 69 tests, build and 18 home map checks passed.
- Not done yet: rename this folder to `Sika` (close Claude Code, servers and editors first, then delete `.next`),
  (GitHub repository renamed to LakuBoy/Sika on 2026-12-05), Google consent screen name, Vercel and Neon names.
- After the folder rename, start Claude Code in the new folder and say "Read HANDOFF.md".

## Phase E (started 2026-12-05). Approved plan: E1 install and low data, E2 offline, E3 languages/RTL, E4 translations.
Plan file: `C:\Users\khati\.claude\plans\effervescent-discovering-kettle-of-e8c2edd6-728d-47a7-8898-bdde55b20f6f.md`
- E1 (install and low data): in main (merge c03ba18, pushed 2026-12-06).
- Passed: type check, 76 tests, build, audit 0, 38 low-data/install checks, 18 home, 36 Ask and 27 planner checks.
- First visit at 375 px: 870 KB before, 846 KB normal now, 471 KB in low-data mode. Zod no longer sent to pages.
- Not done: `opening_hours` (109 KB) is still loaded up front, because every list needs "Open now".
- Not tried: real phone install (needs https, Phase F), Safari and Firefox.

## E2 offline (in main, merge 12ae7fe, pushed 2026-12-06)
- `public/sw.js` (service worker, registered in production only; dev removes it): keeps `/_next/static`, icons and the pages opened
  (network first, saved copy offline or after 6 s). Never keeps /api, /admin, /signin. `next.config.js` sends no-cache for sw.js.
- `lib/offline.ts` + `components/offline.tsx`: "Offline" button in the list chip row. "Save this area" downloads the 3 kinds for the view
  into Cache Storage `sika-saved`; list, dates, delete one, delete everything. When /api/places fails (no network or 5xx) the home list uses
  saved areas that touch the view, with a "Showing places saved on ..." notice. No map tiles are saved.
- Saved places and lists of the signed-in person are copied to the same store (`components/Favorites.tsx`), read-only offline, cleared on sign-out
  while online. Privacy page updated.
- Passed: type check, 82 tests (6 new in tests/offline.test.ts), build, audit. Real production build driven in headless Chrome (CDP, scripts not in repo):
  service worker took control, area saved (78 places), then with the server stopped the app opened, the list came from the saved area with the notice, and a
  place page opened before loaded; a never-opened place page falls back to the home page.
- Not checked: signed-in offline favorites, Safari/Firefox, a real phone (needs https), map pictures offline (Chrome kept old tiles). Place pages not opened
  before only work through the home list, not by direct link. Area names are "Map area lat, lng" unless a searched place is on screen.

## E3 languages and right-to-left (branch `languages`, built 2026-12-06, NOT committed; waiting for the owner to test)
- Next `i18n` routing: `en` (no prefix), `/sw`, `/lg`, `/ar`; `localeDetection: false` (a visitor chooses, the browser language is not used).
- No new package. `lib/i18n/index.ts` (translator with plurals via Intl.PluralRules, `{value}` filling, `offeredLocales`, dates), `load.ts` (server: English
  plus the language, sent per page by getStaticProps/getServerSideProps, so only one language is downloaded), `react.tsx` (`useT`, `useI18n`).
- All screen text is in `lib/i18n/messages/en.ts` (407 entries; plural forms end `_one/_other`). `sw.ts`, `lg.ts`, `ar.ts` are now DRAFTED in full (E4, written by Claude, NOT reviewed by native speakers). Do not put `sw`, `lg` or `ar` in `NEXT_PUBLIC_LANGUAGES` on the live site until a speaker of each has reviewed the file. Arabic carries all six plural forms. Tests fail if any entry is missing.
- Server sentences stay English in the API; the client looks up `err.<English sentence>` in the dictionary (`useI18n().error`). `tests/i18n.test.ts` fails if a screen key or a
  server sentence is missing from en.ts, if a translation has an unknown name, or drops a `{value}`.
- Language menu (`components/LanguageMenu.tsx`): hidden when one language is offered. Live site offers only English unless `NEXT_PUBLIC_LANGUAGES` (for example `en,sw`)
  is set when building; development shows all four. Unreviewed languages therefore stay hidden but still open by address.
- RTL: `<html lang dir>` from `_document`, also updated on client-side switches (`_app`), Chakra `direction`, logical props (`insetStart`, `ps`...), arrows flipped (`flip-rtl`),
  the map stays left to right. No Arabic font is downloaded (system fonts): saves data. Digits are Western in Arabic dates (`ar-u-nu-latn`).
- Choices: the privacy page frame is translated but its body stays English (marked, `lang=en`) until reviewed versions exist; the admin page stays English (staff only);
  Ask and the planner chrome is translated but the AI still reads English; OSM `kind` words ("restaurant") and place names are data and stay as the map has them.
- Cost: each page carries about 5 KB gzipped of wording (home 12.8 KB HTML gzipped). Could be split per page later.
- Passed: type check, 93 tests (11 new), build, E2 offline recheck (saved area opened with the server stopped), headless Chrome at 375 and 1280 px in light and dark on `/ar`,
  `/ar/plan`, `/ar/place/...`: mirrored, no sideways scrolling; language switch en to ar and back changes path, `lang` and `dir`.
- Not done / not checked: real Arabic wording (so no check of Arabic text widths, bidi punctuation such as "?" and "km 1.2" will only be right once Arabic strings exist),
  Safari/Firefox, keyboard use of the language menu, sign-in redirect from `signIn()` (goes to the English /signin), the map attribution line stays English.
