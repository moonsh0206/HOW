# Automation recovery — 2026-12-18

## Verified causes

* Competitive events run 50179414544 failed before collection: `jsdom` was imported before the conditional `npm ci`. Install is now unconditional, immediately after Node setup. Shop had the same ordering; corrected there too. Other collector jobs already installed first. A YAML regression checks every production collector job, one unconditional install, shared Pages lock, and cache existence guards.
* Patch run 50177072069 saved only a generic failure, so its historical HTTP details cannot be recovered. The failure was reproduced from today's real KO/EN/JA official HTML: HTTP 200 in all three languages, but both **Technical Test Notes** and **Retail Patch Notes** use `patch-2026-12-17`. The duplicate identity guard rejected all three pages. Technical-test documents are now excluded from the live-patch parser; duplicate *retail* identities still fail closed. Both facts and competitive-season collection select the retained live block, not the first duplicate DOM ID.
* Dec 17 archive/public JSON both have 14 conditions: all nine originals but no `bronze_plus`/`silver_plus`. Original silver was recovered several hours after other ranks, beyond the existing observation tolerance. Prior code could never repair this coherent-batch requirement.

## Recovery and boundaries

* Missing composite dependencies are unioned. Only stale originals needed by those composites are fetched again, at their actual timestamps. One bounded repair pass per invocation, at most two repair passes per reporting day; 429/503 Retry-After stops subsequent requests. An eight-member bronze-through-grandmaster repair never re-fetches `all`. Same-day valid completed conditions need no API calls. Existing original frames and first valid daily classified ranks remain unchanged.
* Successful observations are atomically checkpointed locally before the next request. The existing Actions persist-on-failure gate saves them and the retry ledger to `how-graph-archive`. The ledger records complete/partial state, missing conditions, requests, repair attempts, and last complete time. A partial collection can publish healthy data, then explicitly fails its final completeness gate; it is never represented as 16/16 success.
* Official transport distinguishes HTTP, network, timeout, validation, cache/304, cooldown and parse failures. At most three transport attempts per URL use exponential 0.5/1s backoff. Long Retry-After is persisted and deferred to a later scheduled run; stale cached bodies do not substitute for failed requests. Failure reports include every source even when all fail. Normal JSON remains untouched on total failure.
* Event/shop source errors now fail their CLI after preserving the last good data and saving diagnostics. Cache save requires an existing file. A separate public JSON comparison recovers missing publication even when source data has not changed; recovery builds from stored data and does not add a second provider collection. JSON-only commits remain conditional on actual archive changes.
* Daily schedules remain 10:00 / 16:00 / 22:00 KST. Patch-source checks stay hourly at :17; detailed graph milestone checks move to :27, avoiding their previous same-minute collision. Shop :37 / events :47 retain the common `pages` lock and no cancellation of running jobs. GitHub can delay scheduled jobs; long-term unattended timing is not established by one dispatch.
* Existing artifact visibility retry, graph/rank restore before every build, publication verification, patch D+1/7/14, Meta Score, rank formulas, UI and Hero Match are unchanged. Stored Dec17 gaps are not backfilled with Dec18 observations.

## Evidence

Local evidence is under `.artifacts/automation-recovery/`: historical run logs/review artifact, `http-state.json` with actual official bodies, `live-source-report.json`, independent candidate JSON, tests/build/Pages logs. Latest real candidate detected `patch-2026-12-17` with 12 source requests and no source errors. Competitive schedule collection returned verified / unchanged / season 6; no end date or drive schedule was invented.

Remote rollout outcomes and final test totals are appended after actual execution. Desktop/mobile graph and rank checks must distinguish browser emulation from physical-device validation. Subsequent unattended scheduled execution and long-term provider outages remain separate from manual dispatch verification.

### Pending-run cancellation

`cancel-in-progress: false` alone protects only the running workflow; the default queue retains only one pending workflow, so another publisher can replace an earlier pending daily collector. All six operating publishers now use `queue: max` with the existing common `pages` group and `cancel-in-progress: false`. This retains up to 100 waiting executions while still serializing deployments. The YAML regression requires this consistently. Source: [GitHub concurrency documentation](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency). Queue capacity and GitHub's schedule delivery are external limits; no unbounded application retry loop was added.

Queued jobs check out current `main` only after acquiring the shared lock. Official patch preparation exports that exact tested source SHA to its publish job, retaining the existing hash/revision checks. This prevents a delayed workflow from starting with an already-obsolete trigger SHA, failing its own freshness gate, or rolling back another publisher's data. A change to main *during* testing still blocks publication as intended.

### Confirmed rollout receipts

* Code commit `00bc229dc89fcabb2d5d94e68a82436b5639304a`: main Pages run **50194304860** succeeded.
* Competitive dispatch **50194328342** succeeded on a clean Ubuntu runner with an HTTP-cache miss. Install preceded collection. Verified season 6, unchanged JSON, normal cache/report creation; deployment correctly skipped.
* Official patch dispatch **50195092930** succeeded: actual latest candidate collected, full tests passed, original history restored, build/Pages checked, notes-only bot commit `ede6dbf`, then same-run Pages deployment. Public digest `cc4ade9c0d667990494c2fe803e0c7e841d36414e3a2302a5e1c343fd4068bf5` confirmed `patch-2026-12-17` at **2026-12-18 09:48:07 KST**.
* Final local suite including queue/revision, midnight reporting boundary and repair exhaustion: **662 passed, 0 failed** (`complete-tests.log`). No source statistics, Meta Score, UI or recommendation profile was edited.
* Pre-collection public Chrome checks: KO/EN/JA × 1440/390, no JS exceptions or horizontal overflow. An on-screen Dec18 real-time point is not evidence of durable Dec18 storage; that must be checked separately after the 10:00 reporting cutoff.

## Changed files

* `.github/workflows/competitive-events.yml`
* `.github/workflows/daily-ranks.yml`
* `.github/workflows/graph-snapshots.yml`
* `.github/workflows/official-patch-notes.yml`
* `.github/workflows/pages.yml`
* `.github/workflows/shop-news.yml`
* `docs/AUTOMATION-RECOVERY-2026-12-18.md`
* `scripts/collect-competitive-events.js`
* `scripts/collect-daily-ranks.js`
* `scripts/collect-official-patch-facts.js`
* `scripts/collect-shop.js`
* `scripts/feed-publication-needed.js`
* `scripts/lib/allDailyCollectionV3.js`
* `scripts/lib/officialFactParser.js`
* `scripts/lib/officialPatchParser.js`
* `scripts/lib/officialSourceHttp.js`
* `scripts/lib/patchCollectionV3.js`
* `scripts/prepare-official-patch-update.js`
* `tests/allGradeDaily.test.js`
* `tests/automationRecovery.test.js`
* `tests/graphArchive.test.js`
* `tests/patchAutomation.test.js`

## December 18 operational verification

* Functional hardening commit: `525d0c0a37b2f85ca12f3666ee384afa76582745`. Its main Pages run **50195758080** passed. Three simultaneous dispatches all survived the queue and completed: events **50195800900**, patches **50195804684**, graph **50195808798**. Events/patches correctly skipped unchanged publication; graph made **0** statistics requests because the newer patch's actual deployment time remains unverified. D+1/7/14 was not inferred from a publication date.
* Daily dispatch **50197377624** started after the 10:00 KST reporting boundary. Actual originals collected **10:01:11.857–10:01:12.987 KST**; archive generated at **10:01:13.316 KST**. **9 original statistics requests, 0 derived requests, 16 conditions, 55 heroes each, 48 role means**. All roles have complete coverage: tank 15/15, damage 24/24, support 16/16. Roster discovery is a separate existing metadata request, not included in the nine statistics requests.
* Permanent data branch commit: `bc54e1eb6215299e217f5f3606fa298e1c8b44f4`. The original successes were persisted **before** tests/build/deploy. The actual candidate then passed **662/662** tests. The same workflow deployed Pages and confirmed **7 protected original graph files plus derived means** at **10:02:54 KST**.
* `verify-data.mjs` compared the entire public rank JSON with `how-graph-archive/daily.json`, recomputed all seven composites from the nine originals and all role means from real hero values. Exact agreement; all 16 rank cohorts report Dec18. Durable ledger: `status: complete`, `missing: []`, `requests: 9`, `lastCompleteAt: 2026-12-18T01:01:13.329Z`.
* Public Chrome: KO/EN/JA × 1440/390 = **96 grade checks**. Every grade displays Dec18, at most five displayed dates in the checked period (below the six-point cap), no horizontal overflow, no JS exceptions. Role comparisons are `ready` or the existing localized-name tie status `ready-stored-order`; comparison tooltips use actual stored times. The checked leading heroes have unchanged ranks, so neutral dashes are correct, not missing arrows. Physical handset testing was not performed.
* Dec17 remains **14/16**, retaining the actual 16:02 original batch and 22:53 silver observation. No current value was re-dated to fill its missing bronze+/silver+ history. Future same-day late-component recovery is covered by coherent-batch, preserved-checkpoint and exhausted-budget regressions.
* Evidence: `verified-data.json`, `browser-2026-12-18.json`, `public-2026-12-18-*-*.png`, `job-154809800333.log`, `complete-tests.log`, `complete-build.log`, `complete-pages.log` in `.artifacts/automation-recovery/`. Local `git diff --check` passed. Existing bundle-size and actions' Node deprecation warnings remain non-fatal and were not suppressed.
* Daily **10:00 / 16:00 / 22:00 KST**, hourly patch **:17**, graph **:27**, shop **:37**, events **:47** remain enabled by workflow definitions. Dispatch success verifies today's operation, not future GitHub schedule delivery, long-term provider availability, or a production outage deliberately induced for testing. Those remain monitoring limits.
* Same-day repeat dispatch **50197929843** succeeded: `daily-already-preserved`, **0 statistics requests / 0 observations / 0 rank updates**, and `Graph publication needed: false`. No test/build/deploy was needed. Exact archive commit `5434f5379f2a41d6eab054ce79663210fbb02784` records the second check at 10:05:25 KST while retaining the first `lastCompleteAt` (10:01:13 KST). Exact-commit raw URLs were used to distinguish GitHub raw branch CDN caching from journal persistence. Public/durable daily JSON still matches exactly.
