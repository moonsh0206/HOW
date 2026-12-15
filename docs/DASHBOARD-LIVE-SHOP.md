# 대시보드 라이브 이벤트와 상점

2026-12-15 KST 로컬 구현 기록.

## 이벤트

`public/data/how-live-events.json`을 같은 출처에서 읽는다. 기본값은 모두 비활성이다. 현재 진행 중인 이벤트 일정을 임의로 넣지 않았다. `schemaVersion`은 1이다.

`competitiveDrive` 또는 `competitiveSeason`에 `active`, `startAt`, `endAt`을 설정한다. 날짜는 시간대가 명시된 ISO 8601 문자열이어야 한다. 선택 필드는 `title`, `seasonNumber`, `featuredUntil`이다. 시즌도 유한한 강조 기간이 필요하다. `featuredUntil`이 있으면 그 시점에 강조를 종료한다. 드라이브를 우선 표시하고, 없으면 시즌을 표시한다. 아직 시작하지 않았거나 종료된 일정은 표시하지 않는다.

남은 시간은 실제 시각에서 계산하고 초 단위로 만료 여부를 확인한다. 문구는 분 단위다. 다른 페이지와 숨겨진 탭에서는 타이머를 중단하며 reduced motion에서는 광원 모션을 끈다. 실제 진행 중인 공식 이벤트 연동은 아직 하지 않았다.

## 상점 원천과 권한

- 현재 상점은 `https://itemshop.gg/api/v1/shop/overwatch`이다.
- 변경 확인은 `https://itemshop.gg/api/v1/rotations`이다.
- 문서와 이용 조건은 `https://itemshop.gg/developers`, `https://itemshop.gg/terms`에서 확인했다.
- 공개 두 API는 키 없이 HTTP 200이었다. ETag와 Overwatch fingerprint가 제공됐다. 키가 필요한 이력 API와 API 키는 사용하지 않는다.
- 페이지는 정적 `public/data/shop/overwatch.json`만 요청한다. 방문자 수에 비례한 외부 API 요청이 없다.
- 실제 65개 상품 중 스킨 종류·명칭 또는 묶음 내용으로 확인되는 판매 중 스킨 관련 상품 42개를 정규화했다. API 원문 이름을 유지했다. 가격 단위는 Coins와 USD를 구분한다.
- 현재 실측 자료에는 정상가와 현재가가 실제로 다른 스킨 관련 상품이 없다. 일부 할인 배지와 두 가격이 상충하므로 배지만으로 할인율을 추정하지 않는다. 할인 화면 검증에는 명시적인 테스트 데이터를 사용했다.
- 신규는 API의 `New` 배지로만 판정한다. 재판매는 정상 수집에서 한 번 사라졌던 itemKey가 다시 등장해야 판정한다. 첫 수집은 과거 판매 이력을 증명하지 않는다. API badge, 가격, 기간 이외의 상품 상태는 만들지 않는다.
- 영웅 연계를 위한 `heroKeys`를 준비했으나 근거 없는 매핑은 하지 않았다.

상품별 `images.card`와 `images.render` URL을 저장하고 원본 이미지를 다운로드하거나 저장소에 재배포하지 않는다. 대표 이미지가 실패하면 render URL을 시도하고, 모두 실패하면 기존 플레이스홀더를 표시한다. `loading=lazy`, `decoding=async`, `object-fit:contain`을 적용했다.

초기 버전은 imagesEnabled=false였다. 후속 실제 이미지 표시 요청에 따라 현재 스냅샷에서는 true로 설정했다. 이 스위치와 수집기의 설정 보존은 유지한다. 이미지 소유권이나 별도의 권리 승인을 확인했다는 뜻은 아니다. 공개 이미지 URL을 직접 연결하며 원본 파일을 저장소에 다운로드하거나 재배포하지 않는다.

출처 링크는 API의 `meta.attribution.url`을 사용한다. Battle.net 상점 기준과 HOW 확인 시각을 하단에 유지했다. 공식 인게임 상점 전체를 포괄한다고 표현하지 않는다.

## 수집과 게시

`node scripts/collect-shop.js --apply`로 로컬 관측을 명시적으로 갱신한다. 기본 실행은 후보 확인만 한다. 응답과 데이터는 원자적으로 기록한다. 외부 오류, 빈 HTTP 응답, 잘못된 구조, stale 응답은 마지막 정상 파일을 보존한다. 공식 스키마의 빈 sections는 진짜 빈 상점으로 처리하고 섹션을 숨긴다. 429/503 Retry-After는 상태 파일에 저장해 다음 실행에서도 준수한다.

`.github/workflows/shop-news.yml`은 매시 37분에 독립 실행하도록 구성했다. 변경 확인은 시간당 한 번이다. fingerprint가 같으면 6시간 동안 상점 본문 조회를 생략한다. 이후 ETag로 재검증하고 관측 확인 시각을 갱신한다. 상품 변경 외에도 이 6시간 주기의 유효 관측 갱신은 공개 JSON 변경으로 게시한다. 12시간 동안 정상 검증이 없으면 UI가 이전 관측 상태를 명시한다. 분 단위 종료 시각은 클라이언트에서도 만료를 적용한다.

게시 변경이 있으면 테스트, 기존 그래프·순위 복원, 빌드, Pages 검증을 먼저 수행한다. 상점 JSON만 커밋하고 동일 워크플로에서 테스트한 Pages artifact를 배포한다. 변경 없는 시간에는 테스트·빌드·배포를 생략한다. 외부 API 오류는 수집 결과로 보고하고 기존 사이트 배포를 유발하지 않는다. HTTP 캐시는 정규화 스냅샷 해시에 연결해, 테스트나 게시가 실패한 후보의 ETag로 이전 공개 파일을 잘못 승인하지 않는다. 기존 Pages와 같은 concurrency 잠금으로 게시를 직렬화한다. GitHub 분기 보호 또는 쓰기 권한 제한이 있다면 푸시 실패로 배포가 중단된다. 실제 예약 실행과 원격 배포 성공은 로컬 검증에 포함하지 않았다.

## 디자인과 그래프

카드는 200px로 고정하고 제목 두 줄, 가격, 할인 상세, 종료 시간, 링크의 Grid 행을 공유한다. 1440px는 5개, 1600px 이상은 6개를 노출한다. 32px 제어 버튼은 양 끝에서 비활성화하고 브라우저 스크롤바를 숨겼다. 네이티브 가로 스와이프와 키보드 스크롤은 유지한다. 320/390px에서도 카드 크기와 가격 기준선이 같다.

정상가가 현재가보다 클 때만 할인율과 절약액을 같은 화폐로 계산한다. 정상가는 취소선, 현재가는 주황색, 할인율은 작은 배지다. 실제 상품명 전체는 title 툴팁으로 유지한다.

그래프는 `dashboardPlotLayout()`에서 화면의 물리 픽셀 기준으로 Y축 영역, 첫 포인트와 수치 공간, 오른쪽 수치 공간을 함께 계산한다. 모든 선, 점, 면적 그라데이션, 날짜, 패치 마커를 같은 좌표로 변환한다. 원본 관측값과 균등 간격은 유지한다. 마지막 라벨끼리의 충돌 회피도 유지한다. 30일처럼 조밀한 관측에서도 시작·최근 수치 공간을 내부 수치보다 먼저 예약한다. 순위 표의 승률·픽률·밴률 헤더와 값 셀만 가운데 정렬한다.

HOT 조건과 패치 집계창 주의 문구는 접힌 정보 아이콘 안으로 옮겼다. 오류·미제공·관측 시각·원본 메타데이터는 유지했다.

## 검증 자료

`.artifacts/shop-live/compact-browser.json`은 KO/EN/JA와 320/390/1440px 9개 조합의 실제 Chromium DOM 측정이다. 카드 높이 200px, 페이지 가로 넘침 0, 페이지 JavaScript 예외 0, 통계 열 center, 첫 관측 수치 3개 모두 노출을 확인했다. 이벤트는 실제 운영 일정이 아닌 테스트 전용 90초 활성 데이터를 사용했다. 정상 API 원본을 fixture로 사용하고 이미지·할인·재판매의 추가 경계 조건은 별도의 테스트 데이터로 검증했다.

대표 캡처는 `compact-shop-1440.png`, `compact-shop-390.png`, `compact-shop-1440-heading.png`, `shop-graph-ko-320.png`다. 브라우저는 기존 저장 통계 응답을 재생하고 상점은 로컬의 실측 JSON을 사용한다. 1920px에서도 6개 상품과 200px 높이를 추가 측정했다. 실제 모바일 기기와 OS 공유 기능은 이번 범위에 포함하지 않는다.

최종 테스트와 빌드 로그는 같은 폴더의 `release-tests.log`, `release-build.log`, `release-pages.log`에서 확인한다.

## 변경 파일

- .github/workflows/shop-news.yml
- public/data/how-live-events.json
- public/data/shop/overwatch.json
- scripts/collect-shop.js
- scripts/verify-pages.js
- src/models/dashboardLiveModel.js
- src/models/shopModel.js
- src/services/dashboardFeedsService.js
- src/views/dashboardLiveView.js
- src/views/dashboardHistoryView.js
- src/views/metaDashboardView.js
- src/views/insightView.js
- src/styles/dashboardLive.css
- src/i18n/dashboard.js
- src/main.js
- tests/dashboardLive.test.js
- tests/dashboardHistoryIntegration.test.js
- tests/integratedPolish.test.js
- tests/hotV2.test.js
- tests/fixtures/itemshop-overwatch.json
- docs/DASHBOARD-LIVE-SHOP.md

## 최종 검증 결과

- 전체 테스트 625개 통과, 실패·취소·건너뛰기 0개.
- 프로덕션 빌드 성공, KO/EN/JA 정적 진입점 678개 생성.
- Pages /HOW/ 자산 42개 검증 통과.
- git diff --check 통과.
- 일반 모션 환경에서 drive-heat 실행 확인. event-motion-0.png부터 2.png까지 연속 프레임 저장. reduced motion 환경은 별도 레이아웃 검증에서 사용했다.
- 실제 휴대폰, 별도의 이미지 권리 승인, 예약 수집 및 공개 배포 결과는 미검증이다.

## 실제 이미지와 현지화 후속 개선

- 원인은 이미지 URL 누락보다 imagesEnabled=false 설정이었다. 현재 true로 활성화하고, 해당 설정을 후속 수집에서도 유지한다.
- 실제 API의 card, render, contents[].image를 확인했다. icon, contents[].images와 URL/크기 객체도 처리한다. 공급자가 폭·높이 정보를 제공하는 여러 버전은 1.8:1에 가까운 버전을 우선한다. 치수가 없으면 API의 카드·렌더·아이콘 구분을 따른다.
- 원본 자료는 images.card가 우선이며 일반 스킨과 묶음, 자리야 신화 무기 스킨에서 직접 표시를 확인했다. 상위 이미지가 실패하면 후보 순서대로 시도하고 모든 후보가 실패할 때만 플레이스홀더로 바꾼다. 코인·배틀패스·티어 이미지로 스킨을 대체하지 않는다.
- 이미지 높이는 96px, 카드 높이는 200px다. object-fit:contain과 하단 그라데이션으로 비율과 텍스트 가독성을 유지한다. 이름 11px, 가격 15px, 보조 정보 9px로 조정했다.
- 반복 상품 링크 문구를 제거하고 카드 전체를 하나의 새 탭 링크로 만들었다. 우상단에는 작은 외부 링크 기호만 둔다. 키보드 포커스와 안전한 rel 속성을 유지한다.
- 실측 API에는 현지화 이름 필드가 없었다. 향후 API에서 제공하면 API 이름을 우선 사용하고, 그다음 public/data/shop/localizations.json을 조회한다. itemKey와 originalName이 모두 맞아야 사전을 적용한다. 같은 itemKey의 상품명이 바뀌면 낡은 번역을 쓰지 않는다.
- 현재 42개 중 37개에 KO/JA HOW 편집 번역을 제공한다. 공식 번역이 검증됐다고 주장하지 않는다. 원문이 모든 항목에 남으며, 5개 미검토 상품은 원문으로 표시한다. EN은 원문을 그대로 사용한다.
- 새로 추가한 사전은 카드 컴포넌트와 독립적이다. 외부 번역 API나 생성형 API를 호출하지 않는다.
- contentVersion=2를 도입해 이전 스냅샷에 묶인 ETag로 이미지 후보 확장이 생략되지 않게 했다. 원본 가격·상태·통계 정책은 유지한다.
- 실제 이미지 검증은 .artifacts/shop-live/images-browser.json에 있다. KO/EN/JA × 320/390/1440px에서 실제 첫 상품의 자연 이미지 크기가 0보다 큰지, 현지화 이름, 200px 높이, 가로 넘침과 JavaScript 예외가 없는지 확인했다. lazy loading으로 화면 주변 이미지만 요청했다.
- fallback-browser.json은 테스트에서 상품 이미지 후보에 404를 반환하여 마지막 플레이스홀더까지 확인하는 별도 자료다. 네트워크 실패를 실제 판매 데이터로 기록하지 않았다.
- 주요 캡처는 image-shop-1440.png, image-shop-320.png다. 최종 로그는 image-release-tests.log, image-release-build.log, image-release-pages.log다.
- 추가 변경 파일은 public/data/shop/localizations.json이며, 이미지 모델·수집기·상점 뷰·상점 CSS·Pages 검증·회귀 테스트와 스냅샷을 함께 수정했다.

후속 검증에서 첫 5개 상품의 실제 이미지가 모두 1920×1080으로 로드됐고 96px 이미지 영역에서 비율을 유지했다. 이미지 후보의 요청 실패로 플레이스홀더가 표시되는 경우도 실제 Chromium에서 확인했다. 전체 테스트는 628개 통과했다. 실제 휴대폰은 에뮬레이션과 구분하며 미검증이다.
