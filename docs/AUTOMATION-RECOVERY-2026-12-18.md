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
