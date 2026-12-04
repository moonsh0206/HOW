# HOW 후속 개선 — HOT·일일 순위·추천 전장

2026-12-04 KST. 로컬 수정·검증만 수행. 시작 시 존재한 이전 작업의 미커밋 변경을 보존했다. Commit/Push/배포/Actions 실행·변수 변경/원격 브랜치 생성/운영 활성화 없음. 기존 그래프·공식 패치·v2.2 정책·모바일 애니메이션을 변경하지 않았다.

## 1. HOT: 데이터 부족·선정 미달·렌더링을 독립 판정

1. 운영 이력 선택: 12월 4일 09:40의 실제 전체 전장 관측과 비교할 이전 24시간~7일 자료가 없음. 이전 기록은 11월 20일이라 `getPreviousResult()`가 `outside-window`, snapshot=null을 반환한다. 오늘 자료가 추가돼도 어제 자료가 소급 생성되는 것은 아니다.
2. 별도 연구 비교: 기존 **11월 27일 조사 캡처**는 운영 스냅샷으로 소급 등록하지 않고 실제 12월 4일 09:40 자료와 비교했다. 동일 아시아 PC 경쟁전 다이아몬드 이상(3등급 균등 평균), 전체 전장. 해당 캡처 한 쌍은 기존 provenance/집계창/기간 게이트를 통과한다. 제공처 실제 집계 기간/패치 적용은 미확인이다.
3. 현행 선정: 픽률 +1%p **및** 승률 +0.5%p, 현재 픽률 ≥1%, 최대3. 이 비교에서 선정 0명. 에코는 승률 조건, 주노는 양쪽 조건 미달이며 트레이서는 양쪽 모두 하락했다.
4. 실제 브라우저의 최근 변화는 PC/모바일 모두 '이전 관측이 1~7일 비교 범위를 벗어났습니다.'를 표시했다. 데이터가 계산됐는데 DOM에서 누락된 문제가 아니다. 렌더링을 강제로 채우지 않았다.

| 영웅 | 픽률 변화 | 승률 변화 | 현행 |
|---|---:|---:|---|
| 에코 | +1.07%p | +0.30%p | 승률 조건 미달 |
| 트레이서 | -0.33%p | -0.23%p | 실제 하락 |
| 주노 | +0.97%p | +0.23%p | 두 하한 미달 |

### 동일 실측에 대한 구분 후보

`src/domain/hotSignalExperiment.js`를 운영 HOT과 분리했다. 비교 가능성·품질 게이트와 기존 하한을 재사용하며 값을 낮추지 않는다.

| 신호 | 조건 | 실측 상위 선정(최대3) |
|---|---|---|
| 픽률 급상승 | 픽률 +1%p 이상, 현재 픽률 ≥1% | 에코 |
| 승률 상승 | 승률 +0.5%p 이상, 현재 픽률 ≥1% | 메르시(+1.50%p), 라인하르트(+1.07%p), 파라(+0.63%p) |
| 동반 상승 | 두 조건 모두 | 없음 |

메르시는 승률이 올라도 현재 승률 40.8%라 강한 메타라고 볼 수 없다. 이처럼 **변화 신호와 추천 강도는 별개**다. 파라는 승률 상승과 픽률 하락을 동시에 보인다. 결과를 HOT에 합쳐 무조건 노출하지 않았다. 현재 한 쌍의 관측으로만 구분 후보를 검증했으므로 여러 날짜·지역·패치에서 후속 검증이 필요하다. 운영 `hot-v2` 선정 정책과 인원수 제한은 그대로다.

자료: `.artifacts/followup/hot.json`. 전체 영웅 delta와 후보가 포함된다. 현재 수치 표는 09:40의 기존 검증된 전체 전장 자료를 기준으로 하며, 12:04의 개별 전장 응답과 혼합하지 않았다.

## 2. 일일 순위: 구현과 실제 운영 상태

- 로컬/공개 `public/data/ranks/current.json`: `generatedAt:null`, `cohorts:[]`.
- [최근 예약 실행 47247499358](https://github.com/moonsh0206/HOW/actions/runs/47247499358): 12월 4일 **10:55:04 KST**, skipped. 최근 3개 예약 실행 모두 skipped.
- 최신 run의 publish job skipped, steps 0개. 수집/파일 게시/Pages 배포가 해당 실행에서 수행됐다는 증거 없음. 실제 공개 JSON도 비어 있다. 일반 사이트의 다른 배포 성공과 순위 게시 성공을 혼동하지 않는다.
- 기존 YAML은 `0 1 * * *`(10:00 KST 예약), `HOW_RANKS_ENABLED == 'true'` 및 main 조건이다. GitHub 예약 실행은 10시 정각을 보장하지 않는다. 변수의 실제 값은 이번 공개 읽기 권한으로 확인/변경하지 않았다. 실행은 가드 단계에서 중단된 상태다.
- `collectDailyRanks`는 3지역 ×9원본 등급 =최대27 요청으로 원본과 7개 합성 등급을 만든다. 지역별16조건, 최대48조건. 전장은 all. 각 조건에서 돌격/공격/지원 **각 역할 전체 영웅의 최종 표시 순서**를 보존한다. 전체 역할 합친 순위는 역할별 순위와 섞지 않는다.
- `buildRankFrame`은 현재 기본 v2.2를 재사용: 공격55:35:10, S/A 픽률8% 및 기존 S 자격; 돌격/지원 기존 정책. 점수 감점/영웅별 예외 없음.
- 비교는 정확히 전 reporting-day 기록, 동일 필터/정책ID/가중치ID/추천 정책ID/roster/패치/집계창이 모두 일치할 때만 생성한다. 정책이 바뀌면 첫날 새 기준선을 만들고 이전 정책 결과와 비교하지 않는다.
- 전일 순위−당일 순위로 ▲/▼/=를 계산한다. 실시간 표시 순서가 바뀌어도 저장 순위와 실시간 순위를 구분하고 실제 두 관측 시각을 접근성 툴팁에 유지한다.
- 저장된 `collectedAt`과 `cache[].collectedAt`은 HOW 조회 시각이다. providerAgeSeconds는 캐시 나이이며 원본 집계 시각을 뜻하지 않는다. 집계창은 `unverified-patch-window` 유지.

### 실제 수정

일반적인 '기록 준비 중'만 표시하던 UI를 공통 `rankDiagnosticText()`로 변경했다. 빈 아카이브, 로드 오류, 전일 기준선 없음, 오늘 대기, 필터 기록 없음, 정책/roster 불일치가 구분된다. 영웅 통계와 대시보드의 역할 선택 화면에 동일 사유를 표시한다. 데이터가 없다는 이유만으로 `=`을 생성하지 않는다.

### 첫 정상 표시 절차(아직 실행하지 않음)

1. 사용자 승인 후 코드 게시와 `HOW_RANKS_ENABLED`, `HOW_RANKS_URL=https://moonsh0206.github.io/HOW/data/ranks/current.json` 확인/설정. Pages Environment 권한 점검.
2. 첫 승인된 정상 수집·테스트·빌드·Pages 게시로 v2.2 기준선 생성. 이 날은 등락 없음이 정상.
3. 다음 reporting-day에 동일 조건/roster/정책으로 정상 수집, 이전 공개 아카이브 복원, comparison 생성.
4. `verify-rank-publication.js`가 실제 공개 JSON과 빌드 후보의 일치를 확인해야 게시 성공으로 판단. Actions 성공/배포 성공/공개 JSON 일치는 독립 확인.
5. 오늘 또는 어제 수집 실패/정책 변경/필터 미지원 시 등락을 생략. 누락 날짜나 11월 자료로 가짜 전일 기준선을 만들지 않음.

자료: `.artifacts/followup/ranks.json`, `rank-jobs.json`, `publicRanks.json`. 원격 설정은 변경하지 않았다.

## 3. 추천 전장: 실측 병목

실제 OverFast 목록에서 지원 표준 전장 **31개** 확인. 기본 아시아 PC 경쟁전 다이아몬드 이상은 전장마다 diamond/master/grandmaster 3응답이 필요하다.

- 통계 요청 **93회**, 목록1회, 모두HTTP200. 불필요한 영웅별 API 호출이 아니라 각 응답이 모든 영웅을 포함한다.
- 실제 cold 통계 스캔 `26,009.7ms`(약26.01초). 이 값은 이미 확인한 목록을 캐시한 뒤의 스캔으로, 최초 목록 요청 `1,709.4ms`는 별도다.
- 원본 응답: 최저 `270.2ms`, 중앙 `775.4ms`, P95 `1,315.3ms`, 최대 `2,403.1ms`.
- 응답 시간 합 `76,329.5ms` / 기존 최대 동시3 ≈25.44초. 실제26.01초는 이 한계에 가깝다. 로컬 정렬/DOM 최적화만으로 전체93콜을 3초로 만들 수 없다.
- Warm batch `0.2ms`, 외부 재요청0. 기존 B형 공유 자체는 이미 구현돼 있었다.
- 실제 전장 이미지3개 HTTP200, 796~1,106ms. 이미지 로딩은 숫자/추천 결과 표시를 막지 않는다. 이미지를 기다린 뒤 결과를 만들지 않는다.
- live 429/실패/재시도는 없었으며, 429는 회귀 테스트로만 검증했다. 실패를 실제 측정했다고 주장하지 않는다.

### A/B/C 비교와 선택

| 방식 | cold 응답 | 요청량 | 최신성 | 유지 비용 |
|---|---|---|---|---|
| A 기존 스캔+캐시 최적화 | 전체 조회는 약26초 | 최초93, warm0 | 기존1시간 TTL | 낮음, 제공처 지연 한계 |
| B 전장 응답을 모든 영웅 공유 | A와 cold 동일, 다른 영웅은 즉시 | 이미 최초93을 공유 | 동일 조건 캐시 재사용 | 기존 구조. 취소 생명주기 보완 필요 |
| C 정기 수집+정적 제공 | 같은 출처 JSON1회 | 방문자 측 해당 기능 외부0, 갱신 시93 | 저장 시각·TTL 명시 필수 | 스케줄·게시·운영 승인 필요 |

**선택: B를 유지하고, 검증된 기본 조건에 C형 정적 공유 관측 캐시를 추가하는 혼합 방식.** TOP3 정렬 코드를 서버용으로 중복 작성하지 않고, 실제31전장 관측을 정적 JSON으로 제공한 뒤 기존 모델로 각 영웅 TOP3를 계산한다. 정렬 수치/동점/저픽률/품질 정책은 그대로이며 client 계산 비용이 작다. '모든 조건의 TOP3 자동 사전 계산 서버'를 새로 만든 것은 아니다.

### 구현

- 정적 자산: `public/data/hero-map-recommendations/asia-pc-competitive-diamond_plus.json`, 약456KB(비압축). 12월4일12:04 실제31전장/93원본 호출로 얻은 공유 통계만 포함.
- 제공처·정책 버전·정확한 필터·전장 전체 범위·원본 provenance·영웅 목록·관측 시각·만료시각·5분 이내 관측 span 검증. 조작한 승률/누락 전장/다른 등급을 섞지 않음.
- 기본 조건의 fresh JSON이면 추천 기능은 같은 출처1회/외부 통계0회. 다른 조건 또는 파일 실패는 기존 제한된 실시간 스캔으로 fallback.
- **TTL을 연장하지 않았다.** 기존 원본 만료시각(최대1시간)을 그대로 사용한다. 정적 파일을 새로 로드할 때 관측 후24시간 이내의 만료 자료는 '이전 관측·갱신 중'으로 표시하며 실제 갱신을 병행한다. 24시간 초과 정적 파일은 거부한다. 이미 화면에 있던 같은 조건의 성공 관측은 기존 오류 복구 정책에 따라 날짜와 stale 표시를 유지할 수 있다. 정적 조회 대기는1.5초로 제한한다.
- 동일 필터 캐시를 영웅 전환 시 동기적으로 조회하여 로딩 화면 대신 해당 영웅의 실제 추천을 바로 계산한다. 다른 필터 캐시는 사용하지 않는다.
- 공유 스캔과 개별 소비자 취소를 분리했다. A 영웅을 떠나도 B의 같은 조건 구독이 유지되면 재사용한다. 구독자0이면 신규 요청을 즉시 멈춰 기다리고 200ms 내 인계가 없으면 작업 취소. 영구 백그라운드 수집 없음. 개별 구독자의 늦은 완료는 기존 generation guard로 차단한다.
- 완전한 이전 성공 자료를 부분 실패 결과로 덮어쓰지 않는다. 새로 받은 일부 자료만 있다면 '일부 전장 기준' 배지로 표시. 확인된 개수만 유지한다.
- 전체 전장 관측 공유와 원본 statisticsService 최대동시3/2개 map worker/150ms dispatch spacing, 기존 실패 cooldown·Retry-After·무한 재시도 금지는 그대로다.
- 원본 snapshots/role-means/ranks/patches는 수정하지 않았다. 새 전장 자산은 별도 경로다.

### Before/After

Node 실측: static 미사용 live26.01초/93통계요청 → 로컬 정적 파일 검증30.7ms/외부0/같은출처1. 이 after는 로컬 파일 응답이며 원격 Pages 인터넷 지연을 측정한 값이 아니다.

Chrome 전체 페이지 진입~첫 추천 DOM 표시 비교:

| 화면 | 정적 캐시 미사용 | 정적 캐시 사용 | 추천 기능 외부 요청 | 다른 영웅 이동 / 추가 전장 요청 |
|---|---:|---:|---:|---:|
| 390px | 27,543ms | 878ms | 93 → 0 | 58ms / 0회 |
| 1440px | 27,286ms | 897ms | 93 → 0 | 64ms / 0회 |

Before 브라우저는 이번에 실제 수집한93응답과 개별 지연을 재생했다. After는 로컬 Pages 정적 파일 경로에서 실제 앱을 실행했다. 양쪽 모두 같은 실제 전장 통계다. 전체 공개 사이트에 배포해 A/B 테스트한 결과는 아니다. 초기 `browser/results.json`의 warmNewRequests 필드는 대시보드 부산3요청까지 포함한 계측 범위가 있었으므로, 최종 영웅 이동 요청 수는 분리해서 다시 저장한 `browser/after-final.json`을 기준으로 한다. 영웅 이동 자체의0요청 assert는 양쪽 모두 통과했다.

## 4. 정적 캐시 갱신 준비와 남은 운영 제한

- `node scripts/collect-hero-map-recommendations.js`: dry-run만 수행, 네트워크/쓰기 없이 기본조건31전장/최대93통계+1목록/최대동시3 계획 출력.
- `--apply`: 승인된 로컬/운영 환경에서만 실제 조회, 완전하고 검증된 batch만 원자적 교체. 일부 실패는 기존 파일 보존. 이 collector의 apply는 이번에 실행하지 않았다.
- 이번 초기 파일은 한 번 측정한 실제 캡처를 `prepare-hero-map-archive.js`로 검증·변환하여 생성했다. 원본 provider 응답은 `.artifacts/followup/live.json`에 보존했다.
- 자동 갱신 workflow/스케줄은 추가·활성화하지 않았다. 기존 graph/patch/ranks 자동화와 별도 운영 승인이 필요하다.
- 동일조건 매시간 갱신을 택하면 통계2,232회/일+목록24회가 필요하다. 제공처 한도/비용과 게시 주기를 검증하기 전 자동 활성화하지 않는다. 모든 지역/등급/모드 확장은 훨씬 큰 비용이므로 이번에는 하지 않았다.
- 운영 갱신 전에는 최초 정적 관측의1시간 fresh 기간이 지나면 stale 표시+기존 실시간 fallback이다. 항상 새 정적 데이터가 준비된다고 보장하지 않는다. 다른 조건의 cold scan 시간도 여전히 제공처 지연에 영향을 받는다.

## 5. 검증

- 전체 테스트 **481개 통과 / 실패0**. 기존 daily-rank 경계/동점/정책/roster/순위 UI 검증 유지.
- 새 검증: 다중 구독 취소 격리, 빠른 영웅 인계, 다른 영웅 즉시 캐시, stale 경고, 부분 갱신 보존, static cohort/TTL/미래 시각/전장 누락 검증, 같은 출처1요청·외부0, HOT 후보와 현행 분리, KO/EN/JA 순위 사유 구분.
- production `npm run build` 성공(exit0), 기존 chunk500kB 경고 유지. 기존 role mean 생성기는 changed:false,71관측 유지.
- Pages 검증 `/HOW/`25 local assets 통과. 새 JSON 폴더·내용 구조도 검사하며 만료했다고 빌드를 깨뜨리지 않도록 저장 당시 구조 검증과 런타임 freshness 판정을 분리했다.
- Chrome390×844,1440×900: 그래프 아래 TOP3 유지, 실제 전장/승률/이미지 확인, 영웅 이동 추가요청0, 가로 넘침 없음, HOT 빈 사유/순위 빈 아카이브 사유 확인, pageerror0. 이미지 캡처는 실제 HTTP200 provider bytes를 재생했다. 모바일 터치 버튼의 기존 동작은 보존했다. KO 브라우저, KO/EN/JA unit 검증을 구분한다.
- 원격 수집·게시·배포·변수/브랜치는 변경하지 않았다. 기존 v2.2/그래프/패치/원본 자료를 보존했다.

자료/화면:

- `.artifacts/followup/live.json`, `performance.json`, `hot.json`, `all-tests-final.log`, `browser/after-final.json`
- [모바일 추천](../.artifacts/followup/browser/390-after-maps.png) / [PC 추천](../.artifacts/followup/browser/1440-after-maps.png)
- [모바일 순위 사유](../.artifacts/followup/browser/390-after-ranks.png) / [PC 순위 사유](../.artifacts/followup/browser/1440-after-ranks.png)

## 6. 이번 후속 작업 변경 파일

이 목록은 이전 작업의 미커밋 파일 전체가 아니라 이번 후속 변경분이다.

- `src/domain/hotSignalExperiment.js`
- `src/views/rankDiagnosticView.js`
- `src/views/heroView.js`
- `src/models/metaDashboardModel.js`
- `src/views/metaDashboardView.js`
- `src/services/heroMapRecommendationService.js`
- `src/controllers/heroMapRecommendationController.js`
- `src/models/heroMapRecommendationModel.js`
- `src/services/heroMapArchiveSource.js`
- `src/views/heroMapRecommendationView.js`
- `src/main.js`
- `src/i18n/ko.js`
- `src/i18n/en.js`
- `src/i18n/ja.js`
- `scripts/verify-pages.js`
- `scripts/lib/heroMapArchive.js`
- `scripts/prepare-hero-map-archive.js`
- `scripts/collect-hero-map-recommendations.js`
- `public/data/hero-map-recommendations/asia-pc-competitive-diamond_plus.json`
- `tests/followupMapsHotRank.test.js`
- `tests/rankRepair.test.js`
- `docs/HOW-FOLLOWUP-HOT-RANK-MAPS.md`
