# 경쟁전 시즌과 드라이브 헤더

2026-12-15 KST 구현·검증.

## 현재 공식 확인 결과

공식 라이브 패치의 2026-12-08 구간은 Season 6: Chasing Shadows를 명시한다. 공식 홈페이지에서 해당 시즌 공지 링크를 발견해 본문을 직접 수집했다.

- https://overwatch.blizzard.com/en-us/news/patch-notes/live/
- https://overwatch.blizzard.com/en-us/news/24316571/crack-the-case-in-overwatch-season-6-chasing-shadows

일반 경쟁전 시즌의 정확한 종료 시각은 확인되지 않았다. 다른 겨울 이벤트의 종료일이나 6v6 미니 시즌의 기간을 일반 시즌 종료일로 사용하지 않았다. 현재 UI는 경쟁전 시즌 6과 공식 종료 일정 확인 중을 표시한다. 공지의 Team Drives January 14-17은 날짜 범위만 있어 원문 사실로 보관하며 임의의 연도·시간대·시각으로 카운트다운을 만들지 않는다.

## 표시 정책

기존 public/data/how-live-events.json의 schemaVersion 1과 competitiveSeason, competitiveDrive 필드를 유지한다. 출처 URL과 verificationStatus=official이 필요하다. 정확한 종료 시각은 endVerification=official인 경우만 카운트다운에 사용한다.

- 드라이브는 공식 시작·종료 시각 사이에 우선 표시한다.
- 드라이브가 끝나면 같은 데이터의 시즌 표시로 즉시 복귀한다.
- 시즌은 번호와 시작 발표일이 확인되면 종료 시각이 없어도 표시한다.
- 시작 후 강조 기간은 3일의 UI 정책이다. featuredUntil은 강조 종료이며 시즌 종료일로 사용하지 않는다.
- 공식 종료 시각이 있으면 초 단위 카운트다운을 갱신한다. 시각이 없으면 확인 중을 표시한다.
- 초마다 카운트다운 텍스트만 갱신한다. 같은 모드에서는 DOM, 불꽃·등장 모션을 재생성하지 않는다.
- 기존 위젯의 단일 1초 타이머를 재사용하고 별도 이벤트 타이머는 추가하지 않았다. 페이지 이탈·숨김·파괴 시 중단한다.

## 공식 수집

collect-competitive-events.js는 기존 공식 패치 공지 파서를 재사용한다. 라이브 패치에서 시즌 시작을 읽고, 공식 홈페이지에서 해당 시즌 기사와 최대 두 개 드라이브 기사 링크를 찾는다. 공식 호스트만 사용한다.

기본 요청은 패치·홈페이지·시즌 공지 3개다. 드라이브 전용 공지가 있으면 최대 두 요청을 추가한다. ETag와 304 및 Retry-After를 처리한다. 기사 본문만 해시해 댓글 수나 관련 기사 갱신으로 불필요한 게시를 하지 않는다.

정확한 일정은 JSON-LD Event, datetime이 있는 time 요소, 또는 연도·시각·명시적 UTC/GMT/PST/PDT가 있는 문장에서만 추출한다. PT만 있거나 월·일 범위만 있는 문장에는 시간대를 추정하지 않는다. 원문 구조를 읽지 못하거나 요청이 실패하면 마지막 정상 파일을 보존하고 검토 가능한 오류를 보고한다. 임의의 일정을 채우지 않는다.

.github/workflows/competitive-events.yml은 기존 Pages 게시 절차를 재사용한 독립 워크플로다. 매시 47분 공식 자료를 확인하고 이벤트 JSON이 변경된 경우만 테스트·기존 그래프/순위 복원·빌드·Pages 검증·해당 JSON만 커밋·같은 artifact 배포를 수행한다. 기존 패치 및 상점 워크플로와 Pages concurrency 잠금을 공유한다. 원격 설정이나 브랜치 보호는 변경하지 않았다. 실제 예약 실행 결과는 미검증이다.

## 디자인과 배치

사각형 테두리, 독립 패널 배경과 그림자를 제거했다. 아이콘·시즌 번호·카운트다운을 우측 영역 중앙에 모았다. PC의 이벤트 슬롯은 헤더 행 높이에 영향을 주지 않도록 배치해 제목과 검색창 좌표를 보존한다. 모바일은 검색창 아래의 한 행을 사용한다.

평상시는 청회색·앰버 광원, 신규 시즌은 금빛 강조, 드라이브는 주황·금색 불꽃 네 겹과 작은 불씨 여섯 개를 사용한다. 광원 가장자리는 마스크로 사라지고 효과는 해당 영역 안으로 제한된다. 움직임은 transform과 opacity 중심이며 reduced motion에서는 정적으로 표시한다.

카운트다운 숫자는 2자리 고정 길이와 tabular-nums를 사용한다. 스크린리더가 매초 다시 읽지 않도록 시간 영역은 aria-live=off이고 모드 제목만 변경을 알린다. 공식 일정 링크를 제공한다.

## 검증 자료와 한계

.artifacts/competitive-events/browser.json은 KO/EN/JA × 320/390/1440px의 9개 조합이다. 실제 공개 시즌 정보에는 카운트다운이 없음을 확인했다. 별도 테스트 일정에서는 초 갱신 중 DOM 유지, 드라이브 만료 후 신규 시즌 강조로 복귀, 강조 종료 후 일반 시즌 전환을 확인했다. PC의 제목·검색창 좌표를 이벤트 없음 상태와 비교했다.

season-1440.png, season-390.png, season-320.png는 실제 확인된 시즌 표시다. drive-1440.png, drive-390.png, drive-320.png는 기능 검증용 가상 일정 화면이며 현재 운영 드라이브 진행 증거가 아니다.

최종 로그는 같은 폴더의 final-tests.log, final-build.log, final-pages.log다. 실제 모바일 기기, 아직 발표되지 않은 공식 종료 시각, 원격 예약·배포 결과는 미검증이다.

## 변경 파일

- .github/workflows/competitive-events.yml
- scripts/collect-competitive-events.js
- public/data/how-live-events.json
- src/models/dashboardLiveModel.js
- src/views/competitiveEventView.js
- src/views/dashboardLiveView.js
- src/styles/dashboardLive.css
- src/i18n/dashboard.js
- tests/competitiveEvents.test.js
- tests/dashboardLive.test.js
- docs/COMPETITIVE-EVENTS.md

최종 전체 테스트 635개가 모두 통과했다. 브라우저 9개 조합에서 페이지 예외·가로 넘침이 없었고, 세 언어 모두 PC의 제목·검색창 좌표가 비활성 상태와 정확히 같았다. 공개 JSON에는 검증된 시즌 6만 반영하며 임의의 종료 시각이나 현재 드라이브를 등록하지 않았다.

## 시즌 신규 영웅 심볼

허드슨 공식 영웅 페이지 https://overwatch.blizzard.com/en-us/heroes/hudson/ 의 렌더를 참고해 HOW용 SVG를 직접 작성했다. 공식 그림을 잘라 넣거나 공식 로고로 표시하지 않는다. 참고 원본은 .artifacts/season-symbol/에만 있고 배포 자산에 포함하지 않는다.

모자형 헤드기어의 넓은 챙·측면 장비 돌기와 각진 오므닉 얼굴판, 좁은 발광 눈을 단순화했다. 18/22/26px에서 렌더링을 확인했다. 상단 실제 크기는 26×28px이며 주황·금색의 단색 SVG와 미세한 drop-shadow를 쓴다. 드라이브에서는 같은 SVG의 glow만 강해진다.

src/data/seasonSymbols.js의 시즌 매핑은 6 → hudson이다. 등록된 newHeroKey 메타데이터를 직접 선택할 수도 있다. 미래 시즌은 새 SVG와 매핑을 추가해 확장한다. 미등록 시즌·잘못된 영웅 키는 마름모 대신 트로피를 사용한다. 외부 이미지 요청이 추가되지 않는다.

가로 간격은 8px에서 5px, 라벨·시즌명 세로 간격은 2px에서 1px로 줄였다. 텍스트를 왼쪽으로 정렬해 심볼과 붙어 보이도록 했다. 기존 헤더 배치·카운트다운·공식 일정 수집은 변경하지 않았다.

이번 변경 파일은 src/data/seasonSymbols.js, src/views/seasonSymbol.js, src/views/competitiveEventView.js, src/styles/dashboardLive.css, tests/seasonSymbol.test.js 및 이 문서다.

검증 자료는 .artifacts/season-symbol/browser.json, sizes.png, season-1440.png, season-390.png, drive-1440.png다. KO/EN/JA × 320/390/1440px의 심볼, 5px 간격과 PC 제목·검색창 위치를 확인했다. 드라이브 캡처는 전환 검증용 일정이며 실제 진행 중인 이벤트를 의미하지 않는다. 실제 모바일 기기는 미검증이다. 전체 테스트와 빌드·Pages 로그는 같은 폴더의 tests.log, build.log, pages.log다.

심볼 단계 최종 검증은 전체 테스트 637개 통과, 프로덕션 빌드 성공, Pages /HOW/ 자산 43개 통과, git diff --check 통과다. 브라우저 9개 언어·너비 조합에서 심볼 간격 5px, 가로 넘침 0, JavaScript 페이지 예외 0을 확인했다.


## 2026-12-15 추상형 심볼 및 시즌 경과 시간

앞선 투구형 심볼과 종료 일정 대기 표시는 이번 변경으로 대체했다. HOW 자체 SVG인 hudson-insignia는 분절된 기계식 우산, 갈고리 손잡이, 탐정의 관찰 렌즈를 결합한다. 얼굴이나 공식 이미지를 복제하지 않으며 외부 이미지 요청을 추가하지 않는다. 시즌/영웅 매핑은 유지하고 미등록 시즌은 기본 트로피를 사용한다. 심볼은 26×28px, 텍스트와의 간격은 10px, 텍스트 내부 행 간격은 0이다. 배경과 테두리는 추가하지 않고 6초 주기의 미세한 명암 변화만 적용한다.

시즌 6 시작 시각은 사용자가 제시한 공식 출시 근거의 2026-12-08 11:00 PST를 UTC로 변환한 2026-12-08T19:00:00Z이다. 공식 안내 출처는 https://overwatch.blizzard.com/en-us/news/24316571/ 및 https://www.youtube.com/watch?v=cPGWzqtETfc 이다. 현재 공식 기사 수집에서는 정확한 시작 시간이 구조화되어 있지 않아 scripts/data/competitive-season-starts.json에 근거와 함께 저장했다. 브라우저/공유 페이지에서 임의의 날짜를 만들지 않는다. 이 작업의 웹 조회 도구로는 기사 본문과 동영상 설명을 다시 추출하지 못했으며, 정확한 시각의 근거는 사용자가 제공한 공식 일정이다. 기존 수집기는 실제 공식 기사 본문을 정상 확인했다.

수집기는 공식 JSON-LD 시작 시각과 시간대가 명시된 시작 문장을 우선한다. 수동 근거는 시즌 번호와 출시일이 모두 일치할 때만 사용하며 새로운 공식 시각이 있으면 대체된다. 향후 공식 문서에서 시각을 추출할 수 없는 시즌은 근거 파일 보완 전까지 시작 시각 미확인으로 표시한다. PT만 적힌 모호한 시각이나 날짜만 있는 자료에서 시간을 추정하지 않는다. 기존 시간 단위 자동 수집 및 변경 시 갱신 정책은 유지한다.

시즌은 floor((Date.now() - Date.parse(startAt))/1000)의 일·시·분·초를 표시한다. 드라이브는 기존 종료 카운트다운을 유지하고 만료 시 같은 1초 타이머에서 시즌 카운트업으로 복귀한다. DOM은 매초 교체하지 않는다. 타이머의 페이지 이탈·비활성 탭 정리 정책은 변경하지 않았다. UTC/서울/도쿄/미국 서부의 독립 프로세스에서 동일한 기준 시각이 모두 6일 6시간 30분 45초로 계산됨을 확인했다.

브라우저 검증은 실제 Chrome의 KO/EN/JA × 320/390/1440px 9개 조합이다. 모든 조합에서 심볼 간격 10px, 텍스트 잘림 없음, 가로 넘침 없음, JavaScript 페이지 예외 없음, 초 갱신 시 DOM 유지, 드라이브 종료 후 경과 시간 복귀, 신규 시즌 강조 종료를 확인했다. 320px는 reduced motion으로 검사했다. PC 제목/검색창 위치는 이벤트 없는 상태와 동일하다. 드라이브 캡처는 테스트 일정이며 실제 진행 사실을 뜻하지 않는다. 실제 휴대폰 및 공개 배포 화면은 미검증이다.

검증 자료는 .artifacts/season-elapsed/browser.json, timezones.json, season-1440.png, season-390.png, season-320.png, drive-1440.png, tests.log, build.log, pages.log에 있다. 프로덕션 빌드와 /HOW/ Pages 자산 43개 검증은 통과했다. 기존 번들 500kB 경고는 남아 있으며 이번 범위에서 번들 구조는 변경하지 않았다.

이번 변경의 최종 전체 테스트는 640개 성공, 실패·스킵 0이다. npm run build, npm run verify:pages 및 git diff --check를 모두 통과했다.
