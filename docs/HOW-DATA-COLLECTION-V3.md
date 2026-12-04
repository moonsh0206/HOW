# HOW 데이터 수집 구조 v3 — 구현 및 검증

2026-12-04 KST. 로컬 코드·실제 관측·테스트 기준. 기존 미커밋 변경을 보존했다. Commit/Push/배포/Actions 실행·변수 변경/원격 브랜치 생성은 수행하지 않았다.

## 1. 결론과 실제 현재 상태

- **매일:** 기본 아시아·PC·경쟁전·다이아몬드 이상·전체 전장 3원본 등급을 한 번 조회한다. 같은 응답으로 v2.2 역할별 표시 순위, HOT용 승률·픽률, 역할 평균을 만든다.
- **패치:** 실제 적용 시각이 검증된 공식 패치만 D+1/7/14에 승률·픽률·밴률 상세 원본을 보존한다. 기존 마지막 유효 패치 전 관측을 baseline으로 조회하며 과거를 새로 만들지 않는다.
- **HOT:** 최근14일 경량 수치를 보존하고 기존24시간~7일 비교/픽률+1%p·승률+0.5%p 정책을 그대로 사용한다.
- **순위:** 기존 최신 순서+전일 delta 표현으로 두 관측의 순서를 복원할 수 있어 별도7일 순위 배열을 중복 저장하지 않는다. 정확히 연속 reporting-day/조건/roster/정책일 때만 등락을 제공한다.
- **역할 평균:** 전체 유효 roster 산술평균 정책을 유지하고 장기 mean을 별도 경량 행으로 남긴다. HOT14일 보존과 독립적이므로30일 그래프를 유지한다.
- 실제 현재 원본3회+영웅 목록1회 조회로 첫 v3 기준선을 로컬에 생성했다. 재실행은 통계 요청0회/updated0으로 건너뛰었다.
- 운영 자동화는 여전히 미활성 상태다. 로컬 성공은 운영 활성화나 Pages 게시 성공을 뜻하지 않는다.

## 2. 기존 구조 검토와 충돌 해결

기존 일일 rank 파일은 이미 순위 배열만 저장했다. 문제는 그래프 일일 수집이 별도 원본을 남기고 HOT이 그 스냅샷에만 의존해, 서로 다른 수집·게시 상태를 가질 수 있다는 점이었다.

| 영역 | 기존 | v3 |
|---|---|---|
| 일일 rank | 3지역9등급 최대27원본 호출 | 기본3원본 호출, 기존 rank 계산 재사용 |
| 일일 graph | 별도 아시아3등급 상세 원본 | daily 응답을 재사용한 mean만 장기 저장 |
| HOT | 원본 snapshot archive 조회 | bounded daily 경량 자료 우선, 원본 fallback |
| 패치 관측 | legacy D+1/3/7/14 및 주간 | 기본 v3는 검증 적용 시각 기반 D+1/7/14 |
| 전장 TOP3 | 별도 검증된 cache | 변경 없음, 일일 전체 전장 응답과 혼동하지 않음 |

기존 legacy 함수/보존 파일은 삭제하지 않았다. `collect-daily-ranks.js --legacy`는 명시적 선택으로 종전 광역 수집을 유지하고 v3 companion을 지우지 않는다. 기존 adaptive plan도 version3이 아니면 종전 정책을 사용할 수 있다. **활성화할 v3 워크플로 경로는 일일 상세 영구 저장을 더 이상 사용하지 않는다.**

## 3. 데이터 흐름

```mermaid
flowchart TD
 API[OverFast diamond/master/grandmaster 실제 응답] --> MEM[동일 배치 · 메모리 공유 statisticsService]
 MEM --> R[v2.2 최종 역할별 표시 순위]
 MEM --> H[승률·픽률 경량 frame]
 MEM --> M[동일 roster 역할별 산술평균]
 R --> D[ranks/current.json]
 H --> D
 M --> D
 D --> B[기존 how-graph-archive branch · daily.json]
 B --> P[테스트 · 동일 후보 Pages 게시 · HTTP 확인]
 P --> UI[공통 daily service 1회 조회]
 UI --> HOT[HOT · 이전24시간~7일 비교]
 UI --> GRAPH[7일·30일 mean 그래프]
 UI --> RANK[전일 역할별 등락]
 OFF[공식 발표 + 별도 검증된 적용 시각] --> PLAN[D+1/7/14 계획]
 PLAN --> DUE{실제 관측 시점에 해당?}
 DUE --> MEM
 MEM --> RAW[해당 시점만 3등급 상세 원본 보존]
 RAW --> PATCH[패치 버전별 조회 · 실제 %p 비교]
```

원격 branch의 `daily.json`은 기존 저장 branch 안의 recovery용 companion이다. 사용자 제공용 새 public 파일은 만들지 않고 기존 `ranks/current.json`을 확장했다. durable 사본과 public 사본은 배포 실패 복구 목적이며 같은 raw payload를 여러 기능별 파일로 중복 저장하는 구조가 아니다.

## 4. 일일 경량 저장 스키마

기존 `schemaVersion:1`, `generatedAt`, `cohorts`를 유지하고 optional `daily`를 추가했다. 구형 rank JSON도 계속 읽는다.

```text
ranks/current.json
 ├─ cohorts[]: 현재 역할별 ID 순서, v2.2 score/recommendation 정책 ID,
 │             roster, 실제 관측 시각, 필터, 전일 비교와 cache-age 근거
 └─ daily.version = daily-light-v3
     ├─ rosters: roster fingerprint → 역할별 ID 목록
     ├─ frames[]: 최근14일 hero IDs + [winRate,pickRate] + 필수 품질/출처/조건
     └─ means[]: 장기 역할 평균3개, coverage, 관측/roster/산출 버전, source identity
```

- 일일 rank cohort에는 원본 수치를 넣지 않는다. HOT frame에도 ban rate/Meta Score를 중복 저장하지 않는다.
- 실제 wins/picks 정밀도와 missing/review 상태를 유지한다. 무의미한 빈 quality 배열만 생략했다.
- 합성 원본 구성3등급/각 실제 수집 시각/관측 span/provenance를 검사한다. 부분 등급·오류·stale·미래의 신규 입력은 보류한다.
- 같은 identity의 수치·품질을 바꾸면 거부한다. 동일 날짜 정상 재수집은 collector에서 생략한다.
- roster fingerprint는 객체 키 순서와 무관하게 계산하고 충돌 시 거부한다.
- 최신 성공 관측을 기준으로14일 HOT window를 유지한다. 실패 복구 merge가 만료 frame을 재도입하지 않는다. **Git 과거 blob 삭제를 의미하지는 않는다.**
- mean은 HOT frame이 만료돼도 남는다. 산출 버전과 roster가 다른 mean은 현재 그래프와 무조건 연결하지 않으며 원본 보존은 유지한다.

실제 첫 관측:

- 수집 시각: `2026-12-04T04:38:16.458Z` (KST13:38:16).
- 필터: Asia/PC/competitive/diamond_plus/all.
- 역할 인원: 돌격15 / 공격23 / 지원16.
- rank comparison:null — 첫날 기준선이므로 등락 없음이 정상.
- HOT frame1개, 장기 mean1개. 새 public rank 파일7,488B.
- 실제 응답은 모두HTTP200. 한 번의 로컬 QA 캡처만 `.artifacts/collection-v3/live-input.json`에 보관했다. 프로덕션 collector는 이 raw QA 파일을 생성하지 않는다.

## 5. 패치 중심 상세 관측

`officialPatchEvents()`가 기존 공식 아카이브와 검토된 카탈로그를 연결한다. 실제 적용 시각은 별도 `deploymentVerification.status=verified`, 공식 근거 URL, 검토 근거 문자열과 유효한 effectiveAt이 필요하다. 발표일만으로 D를 만들지 않는다.

- 현재 카탈로그의 실제 적용 시각은 미확인이다. 따라서 현재 새 D+ 관측은 **시작 대기**가 정확한 상태다.
- D+1/7/14는 실제 effectiveAt+24/168/336시간 이후 각24시간의 수집 window다. 과거 window를 오늘 자료로 backfill하지 않는다.
- 일일10시 실행으로 수집하므로 정밀한 적용+24시간 정각 수집을 보장하지 않는다. 실제 시각이 milestone 범위인지 저장 직전에 다시 검사한다.
- 동일 패치·milestone의 이미 보존된 정상 관측은 재사용한다.
- 새로 적용된 패치/핫픽스가 기존 기간을 가로지르면 이전 패치의 후속 수집을 중단한다. 적용 미확인 신규 발표는 possibleOverlap 경고로 남긴다.
- 기본 상세 저장은 기존 v2 snapshot 형식의3원본 등급과 재검증 가능한 derived 자료다. 다른6등급은 uncollected이며 기존 다른 지역/등급 자료는 보존한다.
- raw 파일에는 heroRoles와 v3 observationPlan을 추가한다. targetPatch는 수집 목적이고 **provider 통계가 그 패치를 반영했다는 증명은 아니다**. source patch/window 검증 상태를 임의 승격하지 않는다.

조회/분석:

- `snapshotService.getPatchHistory(filters,events)` → `buildPatchObservationGroups()`.
- 최신 유효 패치 전 상세 관측을 baseline으로 찾고 baselineAgeDays를 제공한다. 없으면 missing이다.
- before→D+1, D+1→D+7, D+7→D+14, before→D+14의 실제 승률/픽률/밴률 차이를 %p로 계산한다.
- 조건/roster/출처/집계창이 다르거나 검증된 중간 패치가 있으면 비교를 제한한다.
- 현재는 source aggregation window가 미확인이라 인과관계나 패치 효과를 확정하지 않는다.
- 패치 ID/적용일이 미확인인 기존11월·12월 관측을 날짜만 보고 패치 버전에 귀속하지 않는다.
- 실제 원본→확장→합성 이력 경로에서도 v3 plan/역할 정보를 보존하도록 연결했다. 테스트 fixture의 수동 태그만으로 stage가 보이는 구현에 그치지 않았다.

패치 버전별 데이터 조회 API/모델을 제공했으며 새로운 페이지/탭 UI를 추가한 것은 아니다. 기존 영웅 상세 날짜 그래프·전장 비교·추천 전장·패치 카드는 유지했다.

## 6. HOT, 순위, 그래프 표시 시점

### HOT

공통 daily service의 최근14일 자료를 먼저 확인한다. 호환 가능한24시간~7일 전 자료가 있으면 과거 상세 파일 전체를 다운로드하지 않는다. 없으면 기존 snapshot 조회로 fallback한다.

현행 hot-v2의 픽률+1%p와 승률+0.5%p 동시 조건, 현재 최소 픽률, 최대 인원, 출처/기간/집계창 검증을 유지했다. v3 lightweight roster가 달라지면 비교를 보류한다. 자료 없음과 조건 충족 영웅0명을 구분한다.

첫 로컬 관측은 오늘13:38이다. 내일10시 관측과는 아직24시간이 안 될 수 있다. **HOT은 날짜가 달라졌다는 사실만으로 표시되지 않으며**, 이후 실제24시간~7일의 호환 기록과 선정 조건을 모두 만족해야 한다.

### 순위

기존 v2.2 역할별 최종 표시 순서, `previousRank-currentRank`, ▲/▼/=를 그대로 사용한다. 필터/정책ID/추천 정책/roster/집계창/패치 및 연속 reporting-day를 검사한다. 첫날은 미표시, 다음 연속 정상 관측·게시 후부터 가능하다. 정책 변경은 새 baseline이다.

별도7일 순위 history를 저장하는 대신 최신 순서+전일 delta/식별자로 양일 순서를 복원할 수 있으므로 필요한2일 범위로 최소화했다. 여러 날짜의 과거 순위 UI는 이번 범위가 아니다. 기존 다른 조건의 유효 rank cohort는 제거하지 않는다.

### 그래프

legacy `role-means/observations.json`과 v3 장기 mean을 조회 시 합친다. 기존 파일의71관측은 변경하지 않았다. 공통 최신 KST 일 관측을 선택한다. 7일 범위는 실제 점1개/역할,30일은11/6→11/20→12/4의3점/역할을 점선으로 표시한다.

HOT14일 frame 정리 후에도 장기 mean으로30일 그래프가 유지된다. roster/산출 버전이 바뀌면 새 기준으로 구분하며 다른 기준의 과거 평균을 강제로 잇지 않는다. 실제 날짜/원천/관측 시각, 단일 점/오류/빈 상태를 유지한다.

## 7. Actions 통합·중복 방지·실패 복구

새 워크플로를 만들지 않았다.

- `daily-ranks.yml`: 두 기존 gate가 모두 true일 때 일일 v3 수집을 담당. 같은 statisticsService 인스턴스에서 daily와 해당 patch milestone을 처리하므로 동일 실행에서3원본을 공유한다.
- `graph-snapshots.yml`: v3 patch-only 계획. daily 수집이 활성화돼 있으면 별도 자동 수집 job을 건너뛰어 중복 호출/배포를 피한다. 승인된 bootstrap 입력은 예외다.
- 원격 저장은 기존 `how-graph-archive` 한 브랜치를 재사용. 원본 상세와 경량 companion을 Pages 배포 전에 보존한다. main commit/force push 없음.
- daily job의 contents:write는 이 branch 보존에 필요하므로 로컬 YAML에 명시했다. 실제 권한 활성화/실행은 하지 않았다.
- 모든 게시 워크플로의 `concurrency.group=pages`, cancel-in-progress:false 유지. Pages/공식 패치 build에서도 graph restore가 최신 daily companion을 복구하고, public rank restore는 merge해 오래된 게시물이 새 durable 관측을 덮지 않는다.
- 원본 파일/인덱스/companion이 동일하면 원격 데이터 commit을 생략한다. 공개 원본과 daily JSON도 동일하면 테스트·빌드·재배포를 생략한다. 이전 배포 실패로 public만 뒤처진 경우에는 다시 게시할 수 있다.
- daily 일부 실패는 원자적 rank 파일을 교체하지 않는다. 패치 일부 실패는 해당 상세 batch를 보류하고 정상 daily는 보존한다. Retry-After/시도 예산을 기록한다.
- 실패/검토/수집 보고와 배포 후 HTTP receipt를 분리한다. 데이터가 바뀌면 정적 Pages 특성상 전체 site artifact를 배포하며 부분 파일 배포라고 과장하지 않는다.

## 8. API 및 저장량 실측·추정

기본조건,54영웅, 같은 roster/산출 버전이 유지된다는 용량 모델이다. 미래 관측값을 만든 것이 아니다.

- 실제 일일 v3 통계3회+roster1회. 같은 날 재실행 통계0회.
- 기존 후보 설정의 보통 날 rank27+graph3=30회 대비 기본3회로 약90% 감소. 기존 원격 job은 skipped였으므로 **실제 운영 중이던30회가 감소했다는 의미는 아니다**.
- 월30일 통계90회,1년1,095회. roster는 별도 기본1회/실행.
- patch due를 같은 실행에서 처리하면 추가 통계0회, 별도 실행이면 상세3회가 추가될 수 있다. API/metadata cache,429·일부 실패,동시3 제한 유지.
- 추천 전장31×3 캐시는 별도 목적이며 위3회와 섞지 않았다. 이번에 그 수집은 실행하지 않았다.

실측 크기: 기존3등급 상세 파일14,380B / HOT frame3,605B / 장기 mean1,290B / 현재 전체 v3 rank 파일7,488B.

| 기간 | 매일 상세 원본 영구 보관+mean 기준 | v3 활성 데이터 | 감소 |
|---|---:|---:|---:|
| 1일 | 17,555 B | 7,489 B | 57.3% |
| 30일 | 472,014 B | 91,806 B | 80.6% |
| 365일 | 5,721,799 B | 524,291 B | 90.8% |
| 1825일 | 28,601,459 B | 2,409,151 B | 91.6% |

표에는 같은 목적의 patch milestone 원본과 기존 과거 이력을 제외했다. 패치 발생 횟수를 고정하지 않는다. 연간 N개 검증된 patch를 모두 관측한다면 상세 보관량은 대략 `3×N×(약14.4KB+v3 역할/계획 metadata)`이며, 중간 patch/누락/재사용에 따라 줄어든다. 예를 들어 N=24는 시나리오일 뿐 실제2주 주기 보장이 아니다. patch 장기 보관분을 합치면 전체 절감률은 위 일일 부분 수치보다 낮다.

### Git 이력에 대한 중요 한계

활성 HOT frame14일 유지가 과거 Git blob의 물리 삭제를 뜻하지 않는다. 데이터 브랜치 commit 이력에는 과거 경량 값이 남는다. Git pack의 delta 압축 효과는 실제 운영 후 측정해야 하며 표의90~92%를 `.git` 크기 절감률로 사용하면 안 된다.

최악에는 매일 누적 mean을 포함한 새 blob이 남아 미압축 이력이 크게 늘 수 있다. 메타데이터 안정 정렬/동일 후보 skip을 적용했지만, 장기 운영 시 branch pack 크기와 API read 횟수를 관찰해야 한다. 실제14일 물리 TTL이 필요하다면 승인된 object storage 또는 검증된 연도별 아카이브/복구 실험 후 정책을 정해야 한다. **기존 Git 이력 삭제·재작성·원격 저장소 이전은 이번에 하지 않았다.**

## 9. 실행 시간·Pages 비용

- 최신 전체 테스트 로컬 약70초, Vite 약2~3초. npm install/restore/지역화 생성/네트워크·Actions 대기는 별도다. 실제 새 Actions 실행은 하지 않았으므로 새 운영 소요 시간을 실측했다고 보고하지 않는다.
- 최초 실제 수집의 통계3회+roster 응답을 QA artifact에 기록했다. API 단계와 full CI 시간을 구분한다.
- 현재 dist 약16,631,213B(15.86MiB),735파일. 변경일에는 이 전체 artifact를 게시한다. 하루1회라면 월 약476MiB의 단순 비압축 업로드 규모이며 사용자 다운로드 트래픽과는 별개다.
- repository는 공개(private:false)임을 읽기 API로 확인했다. 공식 문서상 공개 저장소의 standard GitHub-hosted runner 실행 분량은 무료지만 계정별 artifact/cache/추가 상품 비용까지0이라고 확정하지 않았다. [GitHub Actions billing and usage](https://docs.github.com/en/actions/concepts/billing-and-usage).
- Pages의 공개 site 크기/대역폭/배포 시간 제한과 계정 사용량을 따로 점검해야 한다. 현재 크기는1GB site 제한보다 작고, 문서의 soft bandwidth 기준은 월100GB다. 실제 사용자 트래픽·청구서는 조회하지 않았다. [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

## 10. 마이그레이션·원본 보존

1. 기존 rank schema1에 optional daily만 추가: 이전 배포 JSON 호환.
2. snapshot v1/v2, 기존 graph index/장기 mean/공식 패치/전장 cache는 그대로 보존. 기존7개 상세 파일과 legacy mean71개를 삭제하지 않음.
3. 오래된 daily raw를 임의로 HOT14일에 backfill하거나 과거 rank를 다시 계산해 새 정책 결과라고 표기하지 않음.
4. 새 patch v3 원본의 role/plan annotation은 실제 확장·합성 경로에 전달. 기존 unknown patch를 자동 분류하지 않음.
5. source 메타데이터 보존과 화면 단순화를 구분. 기존 UI 설명 문구를 복원하지 않음.
6. 경량 장기 mean만으로14일 이전 모든 영웅 수치를 복원할 수는 없다. patch 원본/기존 full archive는 유지하며, 이전 경량 frame은 보존된 Git commit에서 복구 가능하다는 한계를 명시한다. 복구 검증 없이 기존 자료를 지우지 않는다.

## 11. 운영 활성화 체크리스트

현재 공개 상태 재조회:

- graph 최근 run47039261579: skipped.
- daily ranks 최근 run47247499358(12/4 10:55 KST): skipped.
- official patch 최근 run47246320767: success. 이 결과만으로 상세 분석/새 JSON/Pages 반영을 추정하지 않음.
- 공개 branch 목록에는 main/feature만 있고 `how-graph-archive` 없음. 공개 API만으로 Actions 변수의 실제 값은 읽지 못했다. 예약 main 실행에서 활성화 가드가 충족되지 않은 상태로 판단하며 true/false/미설정 값을 단정하지 않는다.

승인 후 순서:

1. 검토된 v3 코드/스키마를 먼저 게시하고 Pages가 새 daily JSON을 읽을 수 있는지 확인. 이번에는 게시하지 않음.
2. Repository Settings → Secrets and variables → Actions → Variables에서 아래 값을 확인/승인:
   - `HOW_GRAPH_ARCHIVE_ENABLED=true`
   - `HOW_GRAPH_PUBLIC_URL=https://moonsh0206.github.io/HOW/data/snapshots/`
   - `HOW_RANKS_ENABLED=true`(bootstrap 완료 뒤 활성화 권고)
   - `HOW_RANKS_URL=https://moonsh0206.github.io/HOW/data/ranks/current.json`
3. GitHub Pages source=Actions, github-pages Environment/배포 branch/main 보호/contents write·pages write·id-token 권한 검토.
4. 기존 graph workflow의 bootstrap=true를 **별도 승인된 첫 실행에서만** 사용해 branch를 생성. 이 단계 자체도 이번에 실행하지 않음.
5. 두 gate 활성화 후 daily workflow10:00 KST 예약을 기다리거나 승인된 첫 수동 실행. 실제 시각을 확인.
6. source durable 저장 → 테스트·빌드 → Pages 배포 → 공개 JSON 일치 receipt를 각각 확인. 실패 시 source commit과 기존 공개 정상 상태로 복구.
7. 연속된 두 reporting-day 기준선으로 rank 변동,24시간~7일 HOT baseline과 실제 선정 조건,7/30일 mean을 확인.
8. 공식 적용 시각의 검토 근거를 카탈로그에 등록하기 전까지 D+ schedule은 대기. 발표일만 대입하지 않음.
9. 원격 repo variable/branch/권한/워크플로 실행/운영 활성화는 사용자 승인이 필요하다. 로컬 수정 완료가 활성화 승인은 아니다.

## 12. 검증 결과

- 전체 테스트 **495개 통과 / 실패0**. 기존 v2.2·패치·전장 cache·애니메이션/모바일 회귀 포함.
- v3 검증: 첫날/연속일 ▲▼=,정책/조건/roster 변경,missing quality,14일 trim과30일/장기 mean,공통3원본 재사용,저장/조회/합성 실제 stage 연결,미확인 적용일/D0/D1/7/14/누락 window/중간 hotfix,원본 보존,429·Retry-After·부분 실패,branch companion 복구/게시 실패,legacy 수집기의 daily 보존.
- `npm run build` 성공(exit0). 기존 mean derive changed:false(71관측), Vite chunk500kB 경고는 남음.
- Pages `/HOW/`25 local assets 검증 통과.
- Chrome390×844/1440×900 ×KO/EN/JA 6케이스: 초기 실제3dot,30일9dot/점선,최신 daily mean 값,공통 current.json1회,메뉴 복귀/Reduced Motion,첫날 rank 사유,가로 넘침 없음,pageerror0.
- 브라우저 provider 응답은 이번 실제 수집의 raw를 재생했다. 일부 무관한 전장 API는 차단해 오류 fallback이 보일 수 있으므로 전체 외부 서비스 운영 정상이라고 과장하지 않는다.
- 역할 평균 산출은 float 정밀도를 유지하고 실제 관측 시각/출처를 보존했다.

증거:

- `.artifacts/collection-v3/live-input.json`, `capacity.json`, `all-tests-final.log`, `v3-tests.log`, `remote-*.json`, `browser/results.json`.
- [모바일 그래프](../.artifacts/collection-v3/browser/390-history.png) / [PC 그래프](../.artifacts/collection-v3/browser/1440-history.png).
- [모바일 첫날 순위](../.artifacts/collection-v3/browser/390-ranking.png) / [PC 첫날 순위](../.artifacts/collection-v3/browser/1440-ranking.png).

## 13. 이번 작업 변경 파일

이전 작업 미커밋 변경 전체가 아니라 v3 관련 변경 목록이다.

- `src/models/dailyLightModel.js`
- `src/models/patchObservationV3Model.js`
- `src/models/rankArchiveModel.js`
- `src/models/snapshotV2Model.js`
- `src/models/compositeHistoryModel.js`
- `src/services/snapshotService.js`
- `src/services/roleMeanService.js`
- `src/controllers/heroController.js`
- `src/domain/insights.js`
- `src/main.js`
- `src/i18n/ko.js`
- `src/i18n/en.js`
- `src/i18n/ja.js`
- `scripts/lib/dailyCollectionV3.js`
- `scripts/lib/patchCollectionV3.js`
- `scripts/lib/dailyRanks.js`
- `scripts/lib/graphArchive.js`
- `scripts/collect-daily-ranks.js`
- `scripts/collect-adaptive-snapshots.js`
- `scripts/graph-archive.js`
- `.github/workflows/daily-ranks.yml`
- `.github/workflows/graph-snapshots.yml`
- `public/data/ranks/current.json`
- `tests/dataCollectionV3.test.js`
- `tests/graphArchive.test.js`
- `docs/HOW-DATA-COLLECTION-V3.md`

## 14. 운영 전 남은 작업

실제 remote 활성화/첫 bootstrap/게시·HTTP 영수증 확인은 미실행이다. 공식 effectiveAt 검토가 없으므로 현재 patch milestone 자동 관측은 대기한다. 장기 Git pack 용량·실제 CI 시간·계정 사용량은 활성화 후 계측이 필요하다. 전체 지역/등급 확대 및 원격 보존 정책 변경도 별도 검토 대상으로 남겼다.
