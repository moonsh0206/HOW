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
