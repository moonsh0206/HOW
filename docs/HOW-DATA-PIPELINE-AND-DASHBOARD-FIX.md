# HOW 데이터 파이프라인·대시보드 통합 점검 및 수정

점검: 2026-12-04 KST. 최신 로컬 working tree에서 구현·검증. 시작 시 미커밋 변경 없음. 원격 쓰기, 워크플로 실행, 변수 변경, 브랜치 생성, 커밋·Push·배포 없음.

## 1. 데이터 흐름과 실제 운영 증거

```mermaid
flowchart LR
 O[OverFast 원본 등급 응답] --> S[원본 스냅샷 + 인덱스]
 S --> H[동일 조건 1~7일 이전 관측 선택]
 H --> HOT[픽률·승률 변화 / HOT / 최근 변화]
 S --> M[전체 영웅 승률의 역할별 균등 평균]
 M --> A[장기 평균 관측 아카이브]
 A --> G[7일·30일 대시보드 그래프]
 B[공식 KO·EN 패치 페이지] --> N[공식 발표 메타데이터]
 B --> V[기존 한·영 상세 분석·검증]
 N --> P[전체 최신 패치 카드]
 V --> P
 V --> D[해당 영웅의 마지막 검증된 변경]
```

- 원격 main 조사 대상 SHA: `ea47e7088ff10d722828b7cc2d7434d0dd9d2ae2`.
- 그래프 워크플로 state는 `active`지만 최근 예약 실행 4회 모두 `skipped`. 가장 최근 [실행 47039261579](https://github.com/moonsh0206/HOW/actions/runs/47039261579)는 12월 3일 13:59:23 KST, publish job 자체가 skipped.
- 조건은 `vars.HOW_GRAPH_ARCHIVE_ENABLED == 'true' && github.ref == 'refs/heads/main'`. 변수의 실제 값은 이번 공개 읽기 API로 확인하지 못했다. `active`는 자동 저장 성공을 의미하지 않는다.
- 공개 브랜치 목록에는 main과 feature 브랜치만 있고 `how-graph-archive`가 없다. 현재 durable graph 저장이 운영 중이라고 보고할 수 없다.
- [패치 실행 46984942971](https://github.com/moonsh0206/HOW/actions/runs/46984942971): 12월 3일 07:26:14 KST, prepare success / publish skipped. 공개 notes.json은 여전히 11월 16일이 최신. 성공한 실행이 신규 JSON/Pages 게시를 보장하지 않는다. 해당 과거 실행의 상세 로그·리뷰 artifact는 다운로드하지 않았으므로 그 실행에서 12월 3일 패치를 봤다고 단정하지 않는다.
- 공개 JSON과 Actions 응답 원본은 `.artifacts/pipeline-fix/publicMeans.json`, `publicNotes.json`, `graph.json`, `patch.json`, `*Jobs.json`, `*Workflow.json`, `branches.json`에 저장했다.

## 2. HOT 미표시의 정확한 원인

운영 원본의 마지막 아시아 다이아몬드 이상 관측은 `2026-11-20T00:24:17.773Z`. 12월 4일 현재 조회와 7일을 초과하므로 Snapshot Service가 `outside-window`로 반환한다. 이후 HOT 판정을 수행할 비교 기준 자체가 없다. 캐시나 DOM 누락으로 영웅이 사라진 사례가 아니다.

현행 `hot-v2`는 픽률 +1.0%p 이상 **동시에** 승률 +0.5%p 이상, 현재 픽률 ≥1%, 최대 3명이다. 관측 간격은 24시간~7일, 동일 원본 조건·파생 버전·집계창·패치 검증 및 품질 정책을 요구한다.

### 실제 수치 비교 — 운영 스냅샷과 구분한 연구 자료

- 이전: 기존 11월 27일 조사 캡처 `docs/qa/damage-tier-calibration/live.json`의 실제 응답. 운영 스냅샷 인덱스에는 등록되지 않은 자료다.
- 현재: 12월 4일 09:40 KST, 아시아 PC 경쟁전 diamond/master/grandmaster 각 1회 정상 응답. `competitive_division`을 사용했다. 다이아몬드 이상은 HOW의 세 등급 균등 평균이며 경기 수 가중 평균이 아니다.
- 비교 시각: `2026-11-27T01:44:05.185Z` → `2026-12-04T00:40:17.757Z`. 현행 provenance/기간 게이트 통과. 제공처 패치 적용 시각·집계 기간은 미확인으로 유지하며, 패치 효과로 해석하지 않는다.

| 영웅 | 픽률 이전 → 현재 | 픽률 변화 | 승률 이전 → 현재 | 승률 변화 | 현행 HOT 제외 이유 |
|---|---|---|---|---|---|
| 에코 | 8.30% → 9.37% | +1.07%p | 50.57% → 50.87% | +0.30%p | 승률 +0.5%p 미달 |
| 트레이서 | 26.17% → 25.83% | -0.33%p | 49.47% → 49.23% | -0.23%p | 픽률 하락 |
| 주노 | 6.13% → 7.10% | +0.97%p | 51.73% → 51.97% | +0.23%p | 픽률·승률 하한 미달 |

픽률 상승 상위 10명:

| 영웅 | 픽률 변화 | 승률 변화 |
|---|---|---|
| 에코 | +1.07%p | +0.30%p |
| 주노 | +0.97%p | +0.23%p |
| 키리코 | +0.90%p | -0.10%p |
| 브리기테 | +0.83%p | +0.20%p |
| 리퍼 | +0.70%p | +0.03%p |
| 라인하르트 | +0.60%p | +1.07%p |
| 애쉬 | +0.43%p | -0.17%p |
| 루시우 | +0.27%p | -0.17%p |
| 모이라 | +0.27%p | -0.40%p |
| 소전 | +0.20%p | +0.00%p |

전체 54명 계산 결과는 `.artifacts/pipeline-fix/hot-analysis.json`에 있다. 현행 선정 영웅은 **없음**.

실험 후보: 기존 비교 가능성·품질 게이트는 유지하고 픽률 +1%p, 현재 승률 ≥48%, 승률 하락 최대 1%p, 픽률 변화 우선·승률 변화 순으로 최대 3명. 이 자료에서는 **에코 1명** 선정. 이 기준은 탐색용이며 운영에 적용하지 않았다. 한 쌍의 관측만으로 승률 하락 허용폭을 확정할 근거가 부족하다. 권고는 먼저 매일 비교 자료를 복구하고 여러 날짜·지역에서 후보를 검증하는 것이다. 에코·주노를 강제로 넣는 예외 없음.

UI는 비교 기록이 없을 때 '변화 없음' 대신 실제 `outside-window` 등 이유를 표시한다. HOT 선정 시 이전/현재 픽률을 함께 노출하도록 보완했다. 기존 변화량·관측 시각 표시는 유지한다.

계측 과정에서 처음 잘못 지정했던 `division` 쿼리의 3개 응답은 `rejected-wrong-query-*.json`으로 분리했으며 통계 계산·저장에 사용하지 않았다. 올바른 쿼리 3회로 다시 검증했다. 무한 재시도나 대규모 요청 없음.

## 3. 역할별 평균 승률 복구

원인 두 가지:

1. 공개/로컬 평균 아카이브의 마지막 날짜가 11월 20일이라 최근 7일에 실제 자료가 없었다. 저장 기능 중단이 주 원인이다.
2. View가 `connectPrevious` 검증을 통과해도 날짜 간격이 정확히 하루가 아니면 선을 끊었다. 11월 6일 → 20일 같은 보존 자료가 연결되지 않았다.

수정:

- 날짜 간격의 하루 제한만 제거. 원본 조건·패치·집계창·provenance 호환성 판단은 유지하고, 중간 무효 관측을 건너 연결하지 않는다.
- 실제 날짜 간격의 X축과 모든 실제 점, 역할별 색상, 현재값 범례, 마지막 관측 시각 유지.
- 최근 7일이 비었고 30일 내 자료가 있으면 '30일 기록 보기' 버튼 제공. 기간을 몰래 변경하지 않는다.
- 10분 이상 지난 후 같은 조건 재진입/refresh 시 아카이브 재확인. 로딩 요청 중에는 중복 시작하지 않으며 기존 token으로 이전 필터의 늦은 응답 차단.
- 원본 fallback까지 실패했는데 빈 성공으로 처리하던 경로는 오류로 구분.

12월 4일 실제 원본 3개 등급 응답을 새 파일 `public/data/snapshots/2026-12-04T00-40-17.757Z.json`로 추가했다. 나머지 6개 등급은 `uncollected`이며 가짜 값 없음. 이 자료에서 원본 3개와 유효 합성 2개를 파생하여 평균 관측은 **66 → 71개**가 되었다.

아시아 diamond_plus 현재 조회 결과:

- 7일: 12월 4일 실제 점 1개씩(3역할), 선을 만들지 않음.
- 30일: 11월 6일 → 11월 20일 → 12월 4일, 3점씩 실제 날짜 간격으로 점선 연결.
- 이전 11월 2일·4일 기록도 보존. 30일 조회 경계 밖이거나 선택 등급과 다른 기록을 끼워 넣지 않음.
- 신규 roster가 달라지면 엄격한 roster 검증과 원본 fallback 유지. 불완전한 역할은 평균 미제공이며 누락 영웅을 제외한 임의 평균으로 바꾸지 않는다.

## 4. 자동 저장 확장 및 공통 원본

기존 graph-snapshots 워크플로와 수집기만 확장했다. 새 워크플로 없음.

- 기존 3지역 9등급 주간 및 검토된 패치 D+1·3·7·14 정책 유지.
- `dailyAsia:true` 계획에서 아시아 PC 경쟁전 diamond/master/grandmaster를 10:00 KST 이후 일 1회 수집. 기존 hourly 예약이 due 여부를 판단하므로 10:17 KST 이후 첫 예약 실행이며 GitHub 지연 가능. 정확히 10:00 실행을 보장하지 않는다.
- 같은 날짜 10:00 이후 완전한 3등급 원본이 있으면 재사용. 전체 아시아 9등급 수집 예정이면 일별 3개를 별도로 호출하지 않음.
- 일반 일별 수집은 통계 3요청 + 필요 시 roster 1요청. 3지역 전체 수집일 상한 27 통계 요청. 자동 재시도는 기존 24시간 내 최대 2회 예산과 Retry-After를 따른다. 좁은 일별 batch에서는 cooldown을 확인한 뒤 남은 요청도 보류.
- 3개 중 하나라도 실패하면 그 일별 묶음 전체 게시 보류. 기존 정상 파일·인덱스는 보존하고 시도 ledger만 남긴다. 미수집 6등급은 기존 v2 schema의 `uncollected`를 재사용.
- 원본에서 HOT/최근 변화와 역할별 평균을 각각 파생한다. HOT 1~7일과 그래프 7/30일은 용도가 달라 동일 기간으로 강제 통일하지 않는다.
- 기존 원본 append-only 보존과 평균 장기 아카이브 유지. 원본 출처 파일·SHA256·구성 등급 연결 유지. 동일 값이 나와도 실제 관측 시각이 다르면 유효한 평탄 관측이며, 이를 새로운 메타 변화로 만들지 않는다.
- Pages 게시 확인은 기존 원본 bytes 검증에 더해 파생 평균 JSON도 빌드와 정확히 같은지 HTTP 확인하도록 확장했다.

로컬 신규 관측만으로 과거 7일 내 운영 기록이 생기지는 않는다. 오늘부터 정상 저장을 이어가야 향후 비교가 가능하다. 11월 27일 연구 캡처를 운영 스냅샷으로 소급 등록하지 않았다.

## 5. 공식 패치 발표/분석 분리

공식 페이지 직접 조회의 로컬 dry-run에서 **12월 3일 패치**가 감지됐지만, 상세 변경이 자동 검증되지 않아 `added=[]`, `pending`으로 남는 것을 재현했다. 기존 코드는 검증된 hero/system change가 한 건도 없으면 패치 자체를 저장하지 않았다.

- 기존 schemaVersion 1의 `patches` 배열/검증 정책 그대로 보존.
- 별도 optional `announcements` 배열: 공식 ID·날짜·제목·종류·고정 공식 URL·원문 해시·영문 근거(있을 때)·분석 상태.
- 발표 식별은 상세 section 파서와 독립적이다. 상세 파싱 실패도 identity/title/hash를 검증한 공식 발표 저장까지 막지 않음. 발표 자체의 구조가 변경되어 식별 불가하면 게시를 차단한다.
- 최신 발표가 최신 상세 검증 기록보다 새롭거나 같은 날짜의 새 원문 revision이면 기본 패치 카드에서 발표/분석 중 표시. 공식 제목도 그대로 노출. 모바일에서는 별도 Grid 행으로 배치하여 분석 문구와 겹치지 않는다.
- 영웅 상세는 기존 `latestHeroPatch`만 사용하므로 분석 중인 새 발표가 아나 등 영웅의 마지막 검증 변경을 덮어쓰지 않는다.
- 같은 발표·원문 반복 수집은 JSON/mtime 변화 없음. 원문 수정은 별도 해시 revision으로 보존하고 예전 검증 facts 삭제 금지.
- 날짜는 공식 anchor 기준, 한국어 제목 날짜 차이와 영문 미매칭은 기존 검토 경로 유지. 발표만 확인한 것을 버프·너프나 통계 반영 확정으로 사용하지 않는다.
- 현재 실제 KO 주소 응답에도 영문 원문이 포함되어 있어 제목은 원문 그대로 표시하며, 임의 한국어 변경 요약을 생성하지 않았다. 상세 분석은 대기 상태다.

공식 출처: [12월 한국어 주소](https://overwatch.blizzard.com/ko-kr/news/patch-notes/live/2026/12/#patch-2026-12-03), [영어](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/12/#patch-2026-12-03). 로컬 저장 metadata만 추가했고 기존 검증 패치 3개/영웅 변경 65건/시스템 변경은 그대로다.

확인 주기는 로컬 YAML에서 하루 1회 → **6시간 1회**로 변경(10/16/22/04시 KST). 일 4회로 최대 6시간+Actions 지연, 기존 월별 확인 범위에서 공식 요청 최대 8회/실행이다. 하루 최대 32 GET 정도이며 중복 내용에는 재배포하지 않는다. 3시간 주기(일8회)는 요청/CI가 두 배이고 현재 요구에 비해 이득이 작아 6시간을 권고했다. 원격 스케줄은 아직 변경되지 않았다.

파이프라인 보고서는 detected/announced/analysisErrors/pending 및 candidate/unchanged/review-required/failed를 구분한다. JSON commit과 Pages 배포는 기존 changed gate·테스트·SHA/digest 검증·동일 workflow artifact 경로를 재사용한다. 이번 작업에서는 게시 단계를 실행하지 않았다.

## 6. 검증과 실제 화면

- 전체 회귀 테스트: 473개 통과, 실패 0. 새 테스트는 일별 KST 경계·중복 재사용·실패 예산·Retry-After, 3등급만 요청/합성, 실제7/30일 조회·점선, 손상 아카이브, 발표-only/상세 파서 실패·중복·기존 영웅 변경 보존, 일별 부분 실패 게시 차단, 공개 평균 JSON 검증.
- `npm run build`: 성공. 평균 생성기는 변경 없음(`changed:false`) 확인. Vite의 기존 500kB 초과 chunk 경고는 남음.
- Pages 경로 검증: `/HOW/`, local asset 24개 통과. 지역화 entry 663개 생성.
- Chrome 실제 실행: 390×844 / 1440×900, KO/EN/JA, 이전 공개 JSON(한국어)과 수정 후 로컬 JSON 포함 8가지 케이스. 7일 실제 점, 30일 3점 연결, 메뉴 복귀와 Reduced Motion, 현재 패치 상태/다국어 표시, pageerror 0.
- 브라우저 통계 요청은 이번에 실제 조회해 저장한 응답을 replay하여 재현성을 확보했다. 전장 API 등 무관한 요청은 차단했으므로 캡처의 전장 카드에는 의도된 네트워크 오류 상태가 보일 수 있다. 이번 브라우저 검증을 전체 외부 API 운영 정상의 증거로 사용하지 않는다.
- '변경 전' 화면은 이전 공개 평균/패치 JSON을 현재 앱에 제공한 재현이다. 별도 과거 앱 바이너리를 실행한 비교가 아니다.
- git 기준 원본 보존 검사: 기존 스냅샷 파일 6개 bytes hash 동일, 평균 관측 66개 동일, 공식 검증 패치 3개와 영웅 변경 65건 동일. `.artifacts/pipeline-fix/integrity.json`.

화면 및 상세 증거(로컬):

- [PC 그래프](../.artifacts/pipeline-fix/browser/1440-graph.png)
- [모바일 그래프](../.artifacts/pipeline-fix/browser/390-graph.png)
- [PC 변경 전](../.artifacts/pipeline-fix/browser/1440-before-7days.png) / [변경 후](../.artifacts/pipeline-fix/browser/1440-after-7days.png)
- [모바일 변경 전](../.artifacts/pipeline-fix/browser/390-before-7days.png) / [변경 후](../.artifacts/pipeline-fix/browser/390-after-7days.png)
- [모바일 신규 패치 카드](../.artifacts/pipeline-fix/browser/390-after-patch.png)
- `.artifacts/pipeline-fix/browser/results.json`, `all-tests-final.log`, `build-final.log`, `official-local-update.json`.

## 7. 운영 반영에 필요한 승인·설정과 남은 일

1. 사용자 코드 게시 승인 후에만 Commit/Push/Pages 배포. 로컬 변경만으로 공개 사이트는 바뀌지 않는다.
2. graph archive 활성화는 별도 승인 필요. Repository Settings → Secrets and variables → Actions → Variables에서 `HOW_GRAPH_ARCHIVE_ENABLED=true`, `HOW_GRAPH_PUBLIC_URL=https://moonsh0206.github.io/HOW/data/snapshots/` 확인. 값은 이번에 읽거나 변경하지 않았다.
3. `how-graph-archive`가 없으므로 최초 승인된 bootstrap 실행과 전용 데이터 브랜치 권한 검증 필요. Environment github-pages와 contents/pages/id-token 권한, 브랜치 보호 검토. 이번에 브랜치를 생성하지 않았다.
4. 예약 수집 → durable 보존 → 평균 생성 → Pages → 실제 HTTP 동일성 확인을 끝까지 운영에서 확인해야 한다. 로컬 테스트가 운영 활성화를 대신하지 않는다.
5. 공식 패치 워크플로는 현재 active지만 prepare 성공/publish skipped가 확인된 상태다. 새 발표 분리 코드 게시 후 같은 원문의 무변경 재실행과 실제 신규 발표 후보 게시를 승인된 운영 절차에서 확인해야 한다.
6. 실제 집계 기준 시각과 패치 반영 여부는 제공처가 확인해 주기 전까지 미확인. roster 변경은 명시적 검토/마이그레이션 필요. 월별 공식 페이지 fetch 자체 실패 시에는 기존 JSON을 보존하고 다음 확인까지 지연된다.
7. HOT 후보 변경은 아직 적용하지 않음. 충분한 일별 비교 자료 확보 후 독립 검토 권고.

## 8. 변경 파일

- `.github/workflows/graph-snapshots.yml`
- `.github/workflows/official-patch-notes.yml`
- `docs/HOW-DATA-PIPELINE-AND-DASHBOARD-FIX.md`
- `public/data/patches/notes.json`
- `public/data/role-means/observations.json`
- `public/data/snapshots/2026-12-04T00-40-17.757Z.json`
- `public/data/snapshots/index.json`
- `scripts/collect-official-patch-notes.js`
- `scripts/graph-archive.js`
- `scripts/lib/dailyAsiaObservation.js`
- `scripts/lib/divisionBatch.js`
- `scripts/lib/graphArchive.js`
- `scripts/lib/graphCollection.js`
- `scripts/lib/officialPatchParser.js`
- `scripts/lib/patchPublication.js`
- `src/controllers/metaDashboardController.js`
- `src/domain/insights.js`
- `src/i18n/en.js`
- `src/i18n/ja.js`
- `src/i18n/ko.js`
- `src/models/officialPatchModel.js`
- `src/services/roleMeanService.js`
- `src/styles/navigation.css`
- `src/views/dashboardHistoryView.js`
- `src/views/insightView.js`
- `src/views/metaDashboardView.js`
- `src/views/patchNoteView.js`
- `tests/damageMetaV22Experiment.test.js`
- `tests/dataPipelineFix.test.js`
- `tests/metaV22Policy.test.js`
- `tests/patchAutomation.test.js`
