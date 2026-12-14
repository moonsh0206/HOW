# 공식 패치 자동화 v2 — 로컬 구현·검증 기록

기준: 2026-12-09 KST. 원격 실행·설정 변경·커밋·푸시·배포는 수행하지 않았다. 기존 미커밋 `docs/HERO-MATCH-MOBILE-VIDEO-REGRESSION.md`를 보존했다.

## 실제 운영 원인

[실행 48140906032](https://github.com/moonsh0206/HOW/actions/runs/48140906032)의 prepare/publish 작업과 Pages 배포 단계는 성공했다. bot 커밋 38a1d47의 JSON 생성 실패가 아니라, 검증기가 대부분의 실제 변경을 보류한 문제였다. 실행 로그와 official-patch-review 아티팩트를 `.artifacts/patch-v2/actions-review/`에 보존했다.

기존 KO 후보 378건 중 11건만 통과했다. 나머지 367건의 배타적 분류는 영웅 매핑 실패 357건, 매핑됐으나 수치 비교 형식이 아닌 항목 4건, 유일한 한·영 대응/단위 검증을 통과하지 못한 수치 항목 6건이다. KO/JA 공식 페이지 본문이 영어로 게시됐는데 기존 파서는 한국어 이름만 검색했다. 별도로 6v6 상위 제목을 하위 역할 섹션에 계승하지 못했고, 특전 묶음 제목 6개를 실제 변경처럼 중복 추출했다. UI는 검증 통과 데이터만 받았으므로 주원인은 렌더링 누락이 아니다.

## 실제 공식 원문 대조

- [EN 12월](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/12/)
- [KO 12월](https://overwatch.blizzard.com/ko-kr/news/patch-notes/live/2026/12/)
- [JA 12월](https://overwatch.blizzard.com/ja-jp/news/patch-notes/live/2026/12/)

2026-12-08 패치는 시즌 6, 신규 영웅 Hudson, 경쟁전 및 6v6 역할 고정 미니 시즌, 전장, 특전, Stadium 변경을 포함한다. 수집한 원본 HTML을 fixtures 및 `.artifacts/patch-v2/`에 저장했다. 최종 사용자 변경 정책에 따라 KO/JA 화면에서 영어 본문을 대신 표시하지 않는다. 해당 언어의 공식 업데이트 대기, 공통 수치 및 공식 영문 링크를 제공한다. 자체 번역은 사용하지 않는다.

| 새 canonical 분류 | 건수 | 처리 |
|---|---:|---|
| 식별된 공식 영웅 변경 사실 | 371 | 원문 표시 |
| 그중 방향 판정 완료 | 242 | 문맥 기반 버프·너프·버그 수정 |
| 그중 방향 판정 보류 | 129 | 사실은 표시, 방향은 보류 |
| 영웅/모드 식별 검토 | 3 | 메인 검토 목록, 영웅별 적용 보류 |
| 특전 묶음 제목 중복 제외 | 6 | 개별 실제 변경만 유지 |

371건의 모드별 분포는 일반 라이브 5v5 73건, 6v6 290건, Stadium 8건이다. 영문 파서에서 기존 KO 추출에 없던 Cassidy/Doomfist 일반 버그 항목 2개를 추가 검출했다. 따라서 기존 KO 후보 378과 새 canonical 후보 380은 동일 분모가 아니다. 검토 3건은 Freja Major Bug Fix 및 Cassidy/Doomfist 버그의 모드를 확정할 수 없는 경우다. 억지로 일반 5v5에 넣지 않았다. Dec 8 일반 변경 46건, Dec 3 일반 변경 3건도 별도로 저장했다.

## 수집·검증·저장 구조

기존 `patches` 배열의 검증 이력 4개 패치/76개 영웅 변경을 그대로 보존했다. 신규 `officialRecords`는 공식 원문 사실, 출처 언어·본문 언어, ID, 날짜, 해시, 모드, 원문, 수치, 방향 상태, 번역 상태, 검토 및 제외 사유를 별도 보존한다. `official-source-v3`는 데이터 구조/검증 정책 식별자이며 HOW 티어 정책과 무관하다.

- CLI 및 prepare는 새 수집 경로를 사용한다. 기존 프로그램 호출의 한·영 검증 계약은 보존해 회귀 테스트한다.
- EN 우선, KO/JA 지연 허용. 정확히 같은 원문 또는 유일한 기술·지표·수치·단위 대응만 번역과 결합한다. 현재 언어의 공식 문구가 일치하지 않으면 언어별 검토로 남기고 그 언어에서는 업데이트 대기를 표시한다. 영어 원문은 EN 화면에서만 직접 표시한다.
- 패치 ID와 출처 해시/정책 해시로 중복 제거한다. 수정·번역 추가는 immutable revision으로 추가하며 기존 기록을 덮어쓰지 않는다.
- 수치 증감만으로 일괄 분류하지 않는다. 쿨다운/궁극기 비용 등 역방향 지표를 구분하며 넉백·지속시간·복합 효과 등은 보수적으로 보류한다.
- 5v5/6v6 상위 문맥을 역할 하위 섹션까지 계승한다. Stadium은 별도다. 중첩 특전 부모 제목을 중복 제외한다.
- 파서 구조 실패는 발표 정보와 검토 상태를 남긴다. 과거 유효 영웅 변경은 유지한다.
- 원자적 임시 파일 검증/rename과 동시 수정 확인, 기존 publication lock 및 prior-history 검증을 유지한다.
- ETag/Last-Modified, 304 캐시, Retry-After 저장을 지원한다. 429/503 즉시 무한 재시도하지 않는다.
- 변경 시 최근 월 최대 3개/언어를 조회한다. 오래된 모든 월을 매번 순회하지 않으므로 그 범위 밖의 과거 수정까지 전수 탐지한다고 주장하지 않는다.

## 신규 영웅 및 UI

공식 KO/EN/JA 로스터와 영웅 상세 페이지에서 허드슨/Hudson/ハドソン, 공격 역할, 초상화, 기술 6개를 수집했다. 공식 registry를 기존 목록에 병합해 총 55명 패치 카드를 지원한다. OverFast 로스터에는 Hudson이 없음을 실제 응답으로 확인했다. API 404에만 검증된 공식 기술 정보로 대체하며 통계·티어·Meta Score는 미제공/미분류다. API 장애 503을 신규 영웅으로 간주하지 않는다. Hero Match의 54명 성향 프로필을 임의 생성하지 않는다.

신규 영웅 직접 접근 시 API 404가 registry보다 먼저 도착하는 경합을 브라우저에서 발견했다. 같은 notes.json Promise를 기다려 해결했으며 추가 요청은 없다. 상태 갱신마다 공식 출처 안내가 중복 삽입되는 현상도 반복 생성되는 정보 영역 내부로 이동해 해결했다.

메인과 영웅 상세는 같은 archive projection을 사용한다. 메인은 최신 공식 패치와 시즌/모드/영웅/시스템 변경을 제공한다. 영웅 상세는 해당 영웅의 실제 마지막 변경을 선택한다. 원문 확인 배지와 방향 보류를 구별하며 통계 반영 여부는 미확인으로 유지한다. 과거 잘못 분류된 Dec 8 legacy 데이터는 삭제하지 않고 새 source record가 화면 선택에서 우선한다. 모바일에서도 검증·보류 요약을 숨기지 않는다. 신규 안내는 KO/EN/JA 공통 번역 카탈로그에 통합했다.

## 자동 실행·게시 복구·비용

로컬 workflow의 예약을 매시 17분(`17 * * * *`)으로 변경했다. 기존 원격은 이 수정이 승인·게시되기 전까지 바뀌지 않는다. 통계 수집 오전 10시 KST 및 v3 파이프라인은 변경하지 않았다. GitHub schedule은 지연 가능하므로 매시 정각 SLA를 보장하지 않는다.

- 변경 없음: 공식 live 3개 요청, 같은 월 재파싱/테스트/빌드/배포 생략.
- 최초 실제 수집: 15개 공식 요청. 기존 54명은 전체 상세를 재수집하지 않는다.
- 신규 패치 일반 경로: 최대 live 3 + roster 3 + monthly 6~9. 새 영웅당 상세 3개 추가. 실제 월 조합에 따라 다르다.
- 무변경 월 30일: 공식 요청 약 2,160개. 공개 JSON 해시 확인은 별도 720회. 304 지원 여부에 따라 전송량이 줄어든다.
- HTTP 조건부 캐시는 Actions cache에 저장하고 아티팩트에는 검토 보고서만 보존한다.
- JSON 변경 여부와 공개 Pages digest 불일치를 분리했다. JSON 커밋 성공 후 Pages 실패 시 다음 실행은 JSON을 다시 커밋하지 않고 같은 검증 경로로 배포를 복구할 수 있다.
- 기존 revision/hash/history 보호, main 일치 확인, branch protection 준수, force-push 금지 유지. 배포 후 공개 ID와 SHA256 일치 확인을 추가했다.

[GitHub 공식 요금 문서](https://docs.github.com/en/actions/concepts/billing-and-usage)에 따르면 공개 저장소의 표준 GitHub-hosted runner 사용은 무료다. 기존 prepare 로그는 약 105초였다. 새 무변경 실행을 30~60초로 가정하면 월 360~720 runner-min이지만 이는 실측 운영 비용이 아닌 예산 추정이다. 캐시·아티팩트 저장 한도와 요금은 계정 정책 확인이 필요하다. [예약 실행 문서](https://docs.github.com/en/actions/how-tos/troubleshoot-workflows)에 따른 지연 가능성 때문에 정각을 피했다.

## 검증 및 증거

저장된 공식 응답을 사용하는 회귀 테스트와 실제 네트워크 조사 자료를 구분했다. 테스트는 원본 수정, 번역 지연/추가, 6v6/Stadium, 일반 패치, 방향 보류, 파서 실패, 중복, Retry-After, 역사 보존, 게시 복구 및 55명×3언어 카드와 신규 영웅 404 fallback을 검증한다. 신규 영웅 registry 지연/중복 요청 회귀 테스트도 추가했다.

최종 실행 결과 및 브라우저 증거는 아래 검증 결과 절에 기록한다. 브라우저 API 응답은 저장된 실제 응답 fixture를 재생한다. 따라서 UI·비동기·라우팅 검증이며 현재 외부 API 운영 가용성 검증과 구분한다.

## 변경 파일 범위

- 자동화: `.github/workflows/official-patch-notes.yml`
- 수집: `scripts/collect-official-patch-notes.js`, `scripts/collect-official-patch-facts.js`, `scripts/lib/officialFactParser.js`, `scripts/lib/officialFactRules.js`, `scripts/lib/officialHeroRoster.js`
- 게시: `scripts/prepare-official-patch-update.js`, `scripts/lib/patchPublication.js`, `scripts/lib/patchDeployment.js`, `scripts/verify-published-patches.js`
- 데이터/SEO: `public/data/patches/notes.json`, `scripts/render-localized-pages.js`
- 모델/서비스: `src/models/officialFactModel.js`, `src/models/officialHeroRegistryModel.js`, `src/models/officialPatchModel.js`, `src/models/heroModel.js`, `src/services/heroDetailService.js`, `src/main.js`
- UI/번역: `src/views/officialSourceView.js`, `src/views/heroPatchView.js`, `src/views/heroDetailView.js`, `src/views/patchNoteView.js`, `src/styles/navigation.css`, `src/i18n/{ko,en,ja}.js`, `src/i18n/officialPatchMessages.js`
- 테스트: `tests/officialPatchV2.test.js`, `tests/patchAutomation.test.js`, `tests/patchDisclosure.test.js`, `tests/systemPatches.test.js` 및 `tests/fixtures/official-*` 신규 실제 응답 fixtures

## 미검증/공개 후 확인할 사항

원격 workflow를 실행하지 않았고 새 주기·자동 게시 복구·배포 후 digest 검사도 로컬 테스트로만 검증했다. 사용자 승인 후 반영한 경우 첫 예약 실행, 실제 신규 JSON 게시, 공개 Pages ID/digest 및 KO/EN/JA 상세를 확인해야 한다. 현재 공식 사이트 구조 변화 전부와 미래 영웅/번역 모든 표현을 완전 자동 보장할 수 없다. 식별/모드가 불확실한 3건과 방향 보류 129건은 남겨 두었다. 이를 임의로 확정하지 않았다.


## 최종 다국어 직접 수집 정책 (추가 요구 반영)

외부 번역 API, LLM 번역, 자체 영문 번역을 사용하지 않는다. 신규 수집 경로의 patchAbilityNames 번역 매핑을 제거했다. 기존 과거 이력의 UI 및 HOW 자체 문구 i18n은 보존한다.

2026-12-09 KST 재확인 결과: KO/EN/JA live 및 2026/12 월별 URL **6개 모두 HTTP 200, redirected=false, text/html UTF-8**. Content-Language 헤더는 없었다. 실제 추출된 Dec 8 변경 417개(영웅 371+일반 46)는 KO/JA URL에서도 영어 본문이었고 한국어/일본어 변경 본문은 0개였다. 단순히 /ko-kr/ URL이라는 이유로 한국어 공식 문구라고 표시하지 않는다. .artifacts/patch-v2/direct-http-results.json에 요청 URL, 최종 응답 URL, 상태, 해시, 제목 및 본문 언어 계수를 보존했다.

공통 patchId/날짜/heroKey/abilityKey/모드/수치/단위/판정은 한 번만 정의한다. abilityKey는 공식 기술 아이콘의 공통 자산 식별자이며 일반 변경은 영웅의 general 영역으로 구분한다. 각 언어의 공식 제목, 영웅명, 스킬명, 사실 문구, URL, 해시, 수집 시각 및 상태는 localizations/texts에 분리했다. 패치 언어별로 새 patchId를 생성하지 않는다. 원문 수정 시 같은 patchId의 immutable revision만 추가한다.

공식 로스터 3언어에서 전체 55명의 명칭을 직접 수집하는 officialHeroNames를 추가했다. 기존 정적 이름표만으로 일본어 영웅명을 추측하지 않는다. 신규 영웅의 기술 정보와 전체 영웅 이름 카탈로그를 구분한다. 문구 연결에는 동일 heroKey/모드/공식 기술 자산 ID/지표/변경 전후 값/단위/범위의 유일한 일치를 요구한다. 같은 인덱스에 있다는 이유만으로 번역을 합치지 않는다. 불일치 항목은 translationReview에 남고 공통 수치를 바꾸지 않는다. 단일 출처 확인과 native 언어 간 교차 일치는 별도 표시한다.

현재 최신 record의 언어 상태는 EN available, KO untranslated, JA untranslated다. KO/JA는 신규 패치 날짜와 공통 변경 수치·방향, 업데이트 대기 및 해당 언어 공식 링크/영문 링크를 제공한다. 후속 공식 번역이 오면 다음 수집에서 그 언어의 문구와 명칭으로 전환한다. 언어 전환은 로컬 정적 JSON만 사용하며 공식 서버 재요청이 없다.

화면은 공식 페이지 전체 본문·개발자 해설을 복제하지 않는다. 영웅별 핵심 사실과 수치만 구조화하며 직접 표시하는 공식 문구는 항목당 최대 220자로 제한하고 원문 링크를 제공한다. 저장된 검증 근거와 원문 해시는 삭제하지 않는다.

합성 언어 회귀 사례는 번역 게시 지연, KO/JA 공식 기술명 변경, 동일 아이콘 및 수치 연결, 수치 불일치 보류를 테스트하기 위한 fixture다. 실제 Dec 8 공식 한국어·일본어 번역 게시가 확인된 것으로 보고하지 않는다. 현재 공식 사이트가 영어를 제공하므로 실제 번역 완료 후의 운영 검증은 미완료다.

공개 Pages 읽기 확인: HTTP 200, Dec 8 legacy 영웅 변경 11건, officialRecords 0건. .artifacts/patch-v2/public-status.json에 digest를 저장했다. 새 데이터는 로컬에만 존재한다. 새로운 다국어 정책 revision을 추가하면서 이전 로컬 후보도 보존했으며 보고 건수는 revision 합계가 아니라 patchId별 최신 revision 기준으로 계산한다.

## 최종 검증 결과

- `npm test`: **604/604 통과**, 실패/취소/스킵 0. 마지막 언어별 원문 검토 상태 변경까지 포함. 로그 `.artifacts/patch-v2/tests-policy-final.log`.
- `node --check src/views/officialSourceView.js`: 통과. 번역 통합 중 발생한 문법 오류 복구 완료.
- `node scripts/audit-i18n.js`: 키 879개, 호출 529개, issues 0.
- `npm run build`: 통과, KO/EN/JA 정적 진입점 678개 생성. 기존 500 kB 초과 JS chunk 경고는 남아 있다.
- `npm run verify:pages`: 통과, `/HOW/` 및 로컬 자산 40개 확인.
- `git diff --check`: exit 0. Windows LF/CRLF 알림은 오류가 아니다.
- 저장된 실제 공식 응답 재생: 변경 없음 3개 live 확인만 수행, 최신 patchId별 영웅 371건·검토 3건, 원본/현재 로컬/원격 기존 이력 모두 보존 검증. `.artifacts/patch-v2/final-nochange-report.json`.
- 실제 Chrome의 모바일 에뮬레이션: KO/EN/JA × 1440/320/390/430px **12개 조합 통과**, pageerror 0, 가로 넘침 0. 메인 최신 날짜/언어 상태, D.Mon 실제 공통 수치와 언어별 문구, Hudson 통계 미제공/공식 정보 및 중복 안내 방지 확인. `.artifacts/patch-v2/browser/results.json`.
- 브라우저는 저장된 실제 API 응답을 재생했다. 외부 Google Fonts 응답 지연으로 초기 캡처가 시간 초과되어 최종 캡처는 해당 폰트 요청을 차단하고 시스템 대체 글꼴을 사용했다. 외부 폰트 네트워크 정상성 및 실제 휴대폰/Safari 검증은 수행하지 않았다. 폰트 코드 자체는 변경하지 않았다.
- 대표 캡처: `.artifacts/patch-v2/browser/ko-390-patch.png`, `ko-390-hero-patch.png`, `en-1440-hero-patch.png`, `ja-390-patch.png`, `ko-1440-hudson.png`. 같은 폴더에 모든 언어/폭의 캡처가 있다. 수정 전 조사·원본 HTML 및 Actions 증거는 `.artifacts/patch-v2/`에 보존했다.

언어별 수치가 다르거나 문구를 안전하게 연결할 수 없는 경우는 단순 번역 미게시와 구분하여 **언어별 공식 원문 확인 중** 상태를 사용한다. 정성적 번역의 연결 근거가 부족한 경우 검토로 남으며, 실제 KO/JA 공식 번역이 나온 뒤의 완전한 운영 갱신은 아직 미검증이다.

추가 변경 파일: `tests/mainMapAndPatch.test.js`는 개별 사실 원문 링크와 주 패치 출처 링크를 구분해 검사하도록 보완했다. 전체 파일 목록은 `.artifacts/patch-v2/changed-files.txt`에 있다. 이 목록의 기존 `docs/HERO-MATCH-MOBILE-VIDEO-REGRESSION.md`는 이번 작업에서 수정하지 않았다.

## 2026-12-14 독립 수집 전환

위 12월 9일의 교차 검증 및 번역 대기 정책을 이 절로 대체한다. 기존 revision은 유지한다.

- 새 원문은 patchId와 언어별로 변경된 해시만 revision으로 추가한다. 출처, 수집 상태, 영웅과 시스템 변경을 해당 언어에 한 번 저장한다. 같은 패치의 최신 언어별 기록은 조회 시 묶는다.
- 각 언어의 수치와 방향은 해당 원문 안에서 검증한다. 다른 언어 게시 여부나 수치 차이로 승인을 막지 않는다. 일본어 문장에 여러 범위가 있으면 판정을 보류한다.
- 미게시와 수집 실패를 구분하고 마지막 유효 기록을 보존한다. 최신 발표와 표시한 본문의 날짜를 분리한다. 영웅과 모드에 맞는 현지어 원문으로 연결한다.
- 12월 11일 영어 4건. 한국어와 일본어 URL은 영어 본문이므로 현지어 대기. 12월 8일 한국어 373건, 영어와 일본어 각 371건. 방향 보류를 확정 버프나 너프로 해석하지 않는다. 재수집 시 live 3회로 변경 없음 확인.
- .artifacts/patch-ci-repair/ 아래 independent-prepare.json, independent-repeat.json, independent-browser.json 참조. 승인 후 새 커밋으로 prepare 및 publish 결과와 실제 Pages JSON을 확인한다.
