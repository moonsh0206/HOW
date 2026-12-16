# All-grade daily observations and precise role graphs — 2026-12-16

## Implementation

Production collect-daily-ranks.js now calls collectAllDailyV3. The previous narrow helper remains for compatibility/tests; scheduled/manual production collection uses the new helper for Asia PC competitive, all maps. The nine provider originals are all, bronze, silver, gold, platinum, emerald, diamond, master and grandmaster (the existing provider's grandmaster/champion bucket). Seven existing *_plus conditions are derived with divisionMembers/combineDivisionStatistics; all is a separate provider observation, never the unweighted average of the other eight. Mean formulas, Meta v2.2 and rank-change scoring are unchanged.

Originals are requested sequentially, with the existing service's cache, timeouts, normalization and Retry-After handling. Original responses are reused for all seven cumulative grades and three role means; deriving does not fetch. Normal fresh daily collection uses nine statistics requests, not sixteen. For the first scope expansion an earlier narrow batch is preserved but not blended with six newly fetched grades. A coherent new nine-original batch is collected once. Afterwards a successful reporting-day original is restored from the durable daily record, not re-requested. Missing grades alone can be retried. Cumulative values are withheld if component times differ by more than the existing five-minute tolerance, or filters, patch/window, roster or provenance are incompatible. An old observation is never relabelled as a new one.

Partial responses preserve every successful original and every derivable group. First classified daily rank positions remain the first reporting-day observation; later scope expansion does not overwrite their comparison baseline. Null stays null, missing/excluded coverage stays in the existing metadata, and the display-only partial-role policy is unchanged. A full collection failure remains an error, after the workflow persists any valid data and the bounded provider cooldown. The daily provider cooldown uses the existing durable attempt ledger; patch attempt counts remain separate, while provider Retry-After is shared. The existing 10:00/16:00/22:00 KST schedules, shared Pages lock, archive branch and immutable original snapshots remain.

## Graph

The Y axis uses actual valid min/max, 12% range padding (minimum 0.015 percentage points), rounded bounds and nice steps beginning 0.05, 0.1, 0.2, 0.5 percentage points. It remains within 0–100, handles a single/constant value and real zero/100 without a degenerate scale, and uses at most seven tick labels. The common domain includes all three role series for honest cross-role comparison. Points, legend and tick labels now show two decimals; unrounded stored values and tooltip precision are unchanged.

One SVG rise wrapper contains paths, dots, gradients and value labels. Axes/dates stay fixed. A 580ms opacity/18-user-unit upward transition begins synchronously after insertion, avoiding a paint at final state before animation setup. Reduced motion and cancellation keep the final visible state. The render key uses relevant observation values/times and loading/error/grade/period/language state rather than every incidental history-object change. Role/metric card changes reuse the same chart. Existing max-six-date display, equal observed-date spacing, endpoint gutters, point tooltips, dotted lines, gradients and role colors remain.

## Verification before live rollout

654 tests passed, including new nine-original/sixteen-condition checks, zero-request reruns, one-failed-grade preservation (13 usable conditions), one-request same-batch recovery to sixteen, delayed incompatible-component withholding, null/new-hero coverage, whole-role-null idempotence, persisted 429 cooldown and dynamic axis boundaries. Animation tests verify all visual plot layers share one wrapper while axes remain separate, and reduced motion/cancellation remain safe.

Local Chrome QA covers KO/EN/JA × 320/390/1440px using captured provider fixtures. It verifies two-decimal values, no axis/value collision or page overflow and no graph recreation during automatic card cycling. Rise frames 0/290/580ms are saved under .artifacts/all-grades. These UI fixture checks are separate from the actual live collection and public data verification to be recorded below. Existing before screenshots are under .artifacts/auto-save-repair/public-graph-*.png. Physical mobile hardware testing is not claimed.

## Live results

Pending actual archive/public verification after rollout; no fixture values are saved as production statistics.


## Actual collection and publication results

[Run 49688754648](https://github.com/moonsh0206/HOW/actions/runs/49688754648) completed successfully against source revision f6f3e37. Actual diagnostic: mode=v3-all-grades, updated=16, observations=16, plannedRequests=9, failures=[]. This was a fresh nine-original collection; the existing hero roster metadata request is separate. Derived grades/role means incurred zero additional statistics requests, and patch observation requests were zero. Original observation instants were 2026-12-16T01:01:23.920Z through 2026-12-16T01:01:26.224Z (10:01 KST); the batch generatedAt is 01:01:26.334Z.

Durable archive commit: 49fbef63d6669f5a0f2e54e5fc6c52359711a5f6. All original protected graph files (seven) remain unchanged. Daily frames/means grew from 28 to 44; the 16 new condition records each contain all 55 hero keys and win/pick/ban tuples. Existing compact canonical snapshot means remain in their prior file; the new daily role means are stored in daily.means and merged by roleMeanService. No old date was added or replaced.

The actual collected candidate passed 654 tests in Actions. Same-run Pages artifact 16947884446 was confirmed; exact public ranks were verified at 01:02:54Z, and graph original bytes/derived means at 01:02:55Z. Independent HTTP verification found public and durable JSON equal and recalculated every saved role mean and cumulative hero tuple from the nine originals, with no discrepancies. UTF-8 compact JSON size is 209735 bytes. The explicit local restore made zero provider requests and retained a backup in .artifacts/graph-sync-backups/2026-12-16T01-05-18.803Z-23940.

| Condition | Tank mean | Damage mean | Support mean | Used/target heroes (tank, damage, support) |
|---|---:|---:|---:|---|
| all | 48.86% | 49.81% | 49.26% | 15/15, 24/24, 16/16 |
| bronze | 48.97% | 50.03% | 48.82% | 15/15, 24/24, 16/16 |
| silver | 48.89% | 49.87% | 49.22% | 15/15, 24/24, 16/16 |
| gold | 48.76% | 49.76% | 49.27% | 15/15, 24/24, 16/16 |
| platinum | 48.87% | 49.79% | 49.43% | 15/15, 24/24, 16/16 |
| emerald | 48.84% | 49.79% | 49.22% | 15/15, 24/24, 16/16 |
| diamond | 49.02% | 49.56% | 49.25% | 15/15, 24/24, 16/16 |
| master | 48.95% | 49.22% | 49.08% | 15/15, 24/24, 16/16 |
| grandmaster | 47.67% | 48.96% | 48.96% | 15/15, 24/24, 16/16 |
| bronze_plus | 48.75% | 49.62% | 49.16% | 15/15, 24/24, 16/16 |
| silver_plus | 48.72% | 49.56% | 49.20% | 15/15, 24/24, 16/16 |
| gold_plus | 48.69% | 49.51% | 49.20% | 15/15, 24/24, 16/16 |
| platinum_plus | 48.67% | 49.46% | 49.19% | 15/15, 24/24, 16/16 |
| emerald_plus | 48.62% | 49.38% | 49.13% | 15/15, 24/24, 16/16 |
| diamond_plus | 48.55% | 49.25% | 49.10% | 15/15, 24/24, 16/16 |
| master_plus | 48.31% | 49.09% | 49.02% | 15/15, 24/24, 16/16 |

The table rounds only for reading; source values remain unrounded. all is a provider aggregate; *_plus are HOW equal-rank composites. In the seven-day view, the newly covered lower grades have only the real December 16 observation and correctly display dots. The thirty-day view also retains genuine November 20 points wherever available; it does not manufacture dates or missing hero/role values. Existing higher grades retain their actual prior observations and at most six displayed dates.

## Public browser and final checks

Actual public Chrome checks passed KO/EN/JA × 1440/390px, all sixteen grades, both 7/30-day periods (192 combinations). All show the December 16 observation, no more than six dates, two-decimal values, no axis/value collision, horizontal overflow or JavaScript page exception. Each page made three initial all-map statistics requests and the count remained three after changing all graph grades/periods: the graph switches reuse stored JSON rather than calling the provider. Map/roster requests are independent existing dashboard behavior. Browser evidence is .artifacts/all-grades/public-browser.json; representative real screenshots are public-diamond_plus-30-1440.png and public-bronze-7-390.png.

Same-cohort background history revalidation now retains the mounted graph while it loads. If the observations are unchanged, refreshed metadata does not replay the rise animation. A real grade/period/data change still rebuilds and animates. A controller regression verifies DOM identity before and after background completion. HTTP 429 and 503 cooldowns persist in the existing durable retry ledger and stop subsequent raw requests for that run.

Final verification on the actual all-grade data: npm test 654/654, zero failures/skips/cancellations; npm run build and npm run verify:pages (/HOW/, 43 assets) passed; git diff --check passed. Existing bundle-size warnings are unchanged. Physical mobile-device testing is not claimed. The primary daily schedule remains 10:00 KST, with 16:00/22:00 catch-ups; later successful same-reporting-day runs reuse the archived originals without statistics API calls. GitHub may delay scheduled job start, so actual collectedAt remains distinct from the reporting-day boundary.


## Changed files

- .github/workflows/daily-ranks.yml
- docs/ALL-GRADE-DAILY-AND-GRAPH.md
- public/data/ranks/current.json
- scripts/collect-daily-ranks.js
- scripts/lib/allDailyCollectionV3.js
- scripts/lib/patchCollectionV3.js
- src/controllers/metaDashboardController.js
- src/models/dashboardAxisModel.js
- src/views/dashboardHistoryView.js
- src/views/metaDashboardView.js
- tests/allGradeDaily.test.js
- tests/dashboardDetailPolish.test.js
- tests/dashboardHistoryIntegration.test.js
- tests/dashboardRise.test.js


Final application revision aad16ae passed Pages run 49691524256. All requested graph and collection code is deployed, and the working tree was clean after the final code/data push. The historical-period wording above was clarified from actual public-browser evidence: the lower-grade seven-day view has one current point, while the thirty-day view can also include preserved November 20 observations.
