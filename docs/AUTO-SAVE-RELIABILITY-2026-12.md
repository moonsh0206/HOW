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
