# Automatic storage and Pages recovery — 2026-12-15

## Confirmed operational causes

The repository variables HOW_RANKS_ENABLED and HOW_GRAPH_ARCHIVE_ENABLED were both true. They were not the direct cause of the missing daily records. The hourly graph job explicitly excluded itself whenever ranks were enabled, so all recent scheduled graph jobs were skipped. The daily collector separately compared its execution time with *the local calendar date's* 10:00 KST, even though rankDay already uses a reporting day beginning at 10:00 KST. Delayed jobs crossing KST midnight returned before-daily-cutoff and did no collection.

Actual run evidence:

| Run | UTC collection log | Result |
|---|---|---|
| [48302942791](https://github.com/moonsh0206/HOW/actions/runs/48302942791) | 2026-12-09 12:34:52 | Collected three requests, persisted 7ef05d8; Pages artifact lookup failed |
| [48577644110](https://github.com/moonsh0206/HOW/actions/runs/48577644110) | 2026-12-10 15:14:40 | before-daily-cutoff, zero requests; Pages artifact lookup failed |
| [48822978595](https://github.com/moonsh0206/HOW/actions/runs/48822978595) | 2026-12-11 16:16:41 | before-daily-cutoff, zero requests, workflow success |
| [48991883517](https://github.com/moonsh0206/HOW/actions/runs/48991883517) | 2026-12-12 15:31:50 | before-daily-cutoff, zero requests, workflow success |
| [49322234116](https://github.com/moonsh0206/HOW/actions/runs/49322234116) | 2026-12-14 15:29:51 | before-daily-cutoff, zero requests, workflow success |

The last archived observation before this repair was 2026-12-13T14:20:34.743Z (December 13 23:20:34 KST), archive commit 3b3e98b. Both public JSON and durable daily.json contained the same record. Preserved dates were December 4,5,6,7,8,9,13. No stored December 10,11,12,14 observation was found. A successful workflow or build is not evidence of a new observation. These gaps must not be backfilled with current statistics.

December 9 has five real grade observations (diamond/master/grandmaster and the two composites). Hudson alone has null win rate; the other 23 damage heroes are present. The existing audited roleMeanRecovery data remains intact. New partial display means can also be recovered directly from retained daily frames, with matching IDs, roster, valid count and excluded hero metadata. Canonical incomplete-roster stored means remain null, and display-only partial means do not alter rank/HOT algorithms.

## Changes

- Remove both enable-variable gates from collection and every Pages builder/restore path. Remote persistence still requires Actions, --apply, an authenticated token and the dedicated archive branch. Existing URLs and repository configuration remain unchanged.
- Daily primary schedule remains 01:00 UTC / 10:00 KST. Two catch-up opportunities are 07:00 and 13:00 UTC / 16:00 and 22:00 KST. GitHub schedules are best-effort and can be delayed. There is no claim of exact execution at 10:00. A preserved compatible reporting day performs zero statistics requests on subsequent runs. Normal collection uses the same three original division requests; means and composites add none.
- Hourly graph job is enabled for existing patch-observations-v3 decisions and deployment recovery. Its bounded durable attempt ledger, Retry-After, D+1/D+7/D+14 windows and no-D0 rule remain. All publishers share the existing pages concurrency group and restore durable data before building.
- The independently confirmed Season 6 release is 2026-12-08T19:00:00Z, from the owner-supplied official article/trailer. Its exact deployment metadata is recorded. Later official patches without an exact verified deployment time must withhold older patch milestones instead of attributing newer data to the older patch. Such a patch still requires verifiable UTC evidence; dates alone are not converted to midnight or guessed hours.
- New daily frames preserve win/pick/ban rates. Existing two-rate frames remain readable and are not relabelled or backfilled. Null is preserved. The 14-day individual lightweight retention and long-lived mean series remain.
- Rank comparisons use the previous compatible stored day, up to 30 days old, with exact filters, scoring/recommendation policy and source window compatibility. Common hero positions are compared separately in each role. A new hero has no delta until a comparable baseline exists; unchanged roles remain usable. Actual dates, common-hero basis and cross-patch warning are exposed in existing tooltips. No tier or score formula changed. Current publication must still match the reporting day; stale data is not shown as today's movement.
- Graph presentation alone keeps the latest six valid observation instants in the selected range. An exact-cohort, quality-checked live observation can replace the same day's displayed point, marked stored:false internally. No automatic browser save or extra API request is introduced. Existing point/path/gradient/axis and equal-date-spacing renderers remain.
- Mobile season symbol and text occupy a centered intrinsic-width grid, with the source arrow absolutely positioned outside the grid tracks. Desktop rules are preserved. Gap is 10px.

## Pages artifact failure

The December 10 log records github-pages upload finalized at 15:16:09.470Z, artifact ID 16420930369. deploy-pages queried metadata at 15:16:09.894Z and reported zero artifacts at 15:16:10.131Z. Names and pinned upload/deploy versions matched. This is an artifact visibility race; the log does not establish GitHub's internal service cause. A same-run authenticated artifact check now waits at most four attempts (5/10/15-second backoff, bounded Retry-After and transient network/HTTP handling). All relevant build jobs receive actions:read. A missing/ambiguous artifact still fails the run; tests and deploy errors are never ignored.

Collection and durable persistence precede build/deployment. Hourly publication-needed can retry deployment from saved source without collecting another daily batch. Daily deployment now verifies both the exact public rank JSON and graph source/derived mean bytes.

## Official patch test

The old failure assumed that Kiriko could never have an official change while reading mutable public notes.json. Current main already uses tests/fixtures/official-source-legacy.json and an explicit first-Kiriko-change fixture. That fix and its assertions were preserved, not rewritten. Updated workflow permission assertions still require exact least-privilege permissions, now including actions:read for artifact verification. New candidate / integration tests remain enabled.

## Local evidence

.artifacts/auto-save-repair contains the full test/build/Pages logs, actual public/durable JSON, browser.json and after-320/390/1440 screenshots. Browser checks cover KO/EN/JA × 320/390/1440. Mobile symbol+text center differs from viewport center by at most 0.008px; no horizontal overflow or page exceptions. UTC count-up and animation element identity survive second updates. The graph shows four actual available dates in this setup and the six-point boundary is covered separately by deterministic tests. 320px uses reduced motion. Actual handset testing is not claimed.

Remote collection/deployment results are appended after the run; this document must not be read as a deployment receipt until that evidence exists.


## Confirmed live collection and publication

[Daily run 49471811303](https://github.com/moonsh0206/HOW/actions/runs/49471811303), source revision a5e5ad5, completed successfully. Its actual log records daily reason collected, updated=1, plannedRequests=3. The observation is 2026-12-15T05:35:34.769Z (14:35:34 KST). Durable archive commit is 0cc3135663aa41df68d6e8e004893c04a0a55137. Lightweight frames and persistent role means increased from 23 to 28, preserving all old records and adding the five grade conditions from the same three original requests. The patch decision was no-current-milestone; detailed statistics requests were zero. Season 6 D+7 opens at 2026-12-15T19:00:00Z; no earlier record was relabelled as that milestone.

This run passed all 647 tests *against the actual newly collected candidate*. It confirmed same-run Pages artifact 16848255646, deployed Pages, confirmed exact public rank JSON at 05:37:04Z and seven original graph files plus derived means at 05:37:05Z. Direct HTTP comparison separately confirmed public and durable daily JSON match, with today's cohort and actual baseline December 13. All role counts are 15 tank / 24 damage / 16 support. Daily deltas are tank 6 up / 3 down / 6 unchanged, damage 10 up / 11 down / 3 unchanged, support 6 up / 5 down / 5 unchanged.

The existing explicit local sync command restored the same new rank file with providerRequests=0, unchanged seven source snapshots and a backup at .artifacts/graph-sync-backups/2026-12-15T05-36-35.332Z-7716. The tracked rank file is a copy of the validated durable observation, not a second collection or a fabricated backfill.

Actual public Chrome checks at 1440 and 390px confirmed December 8/9/13/15 graph dates, changes in every role and real December 13→15 timestamps in tooltips. No page errors or horizontal overflow occurred. Public screenshots are public-1440.png, public-390.png and public-graph-*.png under the artifact folder. Mobile testing is browser emulation, not a physical device.

The former text claiming yesterday/today or stored-at-10:00 was corrected in KO/EN/JA to daily observed ranks / latest comparable observation. 10:00 is the reporting boundary and schedule, not a claim that a delayed observation was fetched at exactly 10:00. Tooltip timestamps remain the real collection instants.

Local final verification on the restored real candidate passed 647/647 tests, build, Pages base=/HOW/ (43 assets) and git diff --check. An existing large-bundle warning remains unrelated to this repair. Next same-day catch-up opportunities are 16:00 and 22:00 KST; they should reuse today's preserved observation with no statistics requests. The next primary schedule is December 16, 10:00 KST. Future execution time remains subject to GitHub scheduling delays.


## Official automation and final public checks

[Official patch run 49472704460](https://github.com/moonsh0206/HOW/actions/runs/49472704460) completed prepare and publish successfully. The actual changed candidate passed all 647 tests and build, same-run artifact visibility was confirmed, and commit 6d50775 published verified source updates. Publication receipt reports current digest 29eca3c2b02ae4ee9796c5f550b8de59b1b6aa219913ce27b5992180155e13e7 and patch-2026-12-11. Legacy raw patches and new officialRecords are separate structures; inspecting only the legacy patches array incorrectly reports December 8 as latest. After this independent patch deployment, public ranks still exactly matched the durable December 15 observation; no saved rank/graph regression occurred.

Public 1440/390 checks additionally exercised 30-day views for diamond, master, grandmaster, diamond_plus and master_plus. Every grade displayed six actual dates with December 15 last. Switching back to 7 days displayed the four available dates. Public browser tests and screenshots passed with no page exceptions or horizontal overflow. Full records are in public-browser.json; screenshots include public-graph-1440.png and public-graph-390.png. The programmatic grade/period changes target the underlying native select used by the existing custom control; this check is distinct from a manual handset interaction.

The newly confirmed December 11 patch still requires an official verified exact deployment timestamp before detailed D+1/7/14 attribution. Its note date is not used as a deployment hour. The existing guard withholds an older patch's milestone while a newer patch's effective time is unknown. Daily lightweight collection and deployment are fully active independently of that uncertainty.


A final audit found another V2 integration omission: officialPatchEvents read legacy patches/announcements but ignored officialRecords. It now merges official source-only V2 records by patch ID before calculating the existing milestone policy. December 11 therefore correctly participates in supersession checks, with unknown effective time remaining unknown. This is covered by an explicit source-only-record regression test; it prevents both missed new patches and false D+7 attribution to December 8 after the later patch announcement.


## Final local verification and files

After incorporating bot commit 6d50775 and the official-record scheduling fix, the final full suite passed 648/648, with zero failures, skips or cancellations. Production build and Pages verification passed. Both source/data branches and all immutable original observations were preserved.

- .github/workflows/competitive-events.yml
- .github/workflows/daily-ranks.yml
- .github/workflows/graph-snapshots.yml
- .github/workflows/official-patch-notes.yml
- .github/workflows/pages.yml
- .github/workflows/shop-news.yml
- docs/AUTO-SAVE-RELIABILITY-2026-12.md
- public/data/patches/notes.json
- public/data/ranks/current.json
- scripts/collect-daily-ranks.js
- scripts/graph-archive.js
- scripts/lib/dailyCollectionV3.js
- scripts/lib/pagesArtifact.js
- scripts/wait-pages-artifact.js
- src/controllers/metaDashboardController.js
- src/data/patchCatalog.js
- src/i18n/dashboard.js
- src/i18n/en.js
- src/i18n/ja.js
- src/i18n/ko.js
- src/models/dailyLightModel.js
- src/models/dailyRankModel.js
- src/models/dashboardHistoryDisplay.js
- src/models/patchObservationV3Model.js
- src/models/rankArchiveModel.js
- src/services/roleMeanService.js
- src/styles/dashboardLive.css
- src/views/rankChangeView.js
- tests/autoSaveReliability.test.js
- tests/dailyRank.test.js
- tests/dashboardHistoryIntegration.test.js
- tests/dataCollectionV3.test.js
- tests/graphArchive.test.js
- tests/lightweightRanks.test.js
- tests/pagesArtifact.test.js
- tests/patchAutomation.test.js
