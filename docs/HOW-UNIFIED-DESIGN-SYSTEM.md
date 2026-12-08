# HOW Unified Design System

2026-12-08 KST. 기존 Vanilla JS/ESM/MVC/Vite와 미커밋 작업을 보존한 UI 단계다. React/GSAP 도입, API·캐시·티어·관측 정책 변경은 없다.

## 감사 결과 및 적용

| 영역 | 발견한 일관성 문제 | 적용 및 보존 |
|---|---|---|
| 대시보드 TOP/HOT | 여러 버튼 타이밍/강조색 분산 | 공통 상태/모션 변수. 기존 프레임·마그마·숫자·자동 순환 유지 |
| 영웅 티어 목록/즐겨찾기 | 카드·필터·새로고침의 경계/초점 차이 | 공통 버튼/Surface/포커스, 역할 선택의 장식 인디케이터. 티어/정렬/별 저장 유지 |
| 영웅 상세/관측 그래프 | 차트·탭·툴팁 모션 값 분산 | chartMotion/공통 툴팁. 실제 축/점/점선·지표 전환 유지 |
| 추천 전장 | 초기 텍스트 로딩만 존재 | 정보와 같은 폭의 장식 스켈레톤. 동일 조건 성공 데이터/부분·저픽률/오류 안내 유지 |
| 패치노트 | 카드/상태의 경계와 강조 차이 | 공통 Surface·제목·상태. 최신 관련 변경/버프·너프 판정 유지 |
| HOT/카운터/시너지 | 보조 카드의 정보 위계 차이 | 공통 카드 토큰. 데이터/검증 출처/선정 정책 유지 |
| 전적 검색 | 첫 조회의 빈 공간/브라우저 기본 버튼 느낌 | 구조형 스켈레톤·CTA·입력 focus·오류 표현. 검색/이름/Enter/캐시 유지 |
| 플레이어 상세 | 수치/보조 정보의 대비 차이 | 기존 stat-cell/hero-card의 공통 Surface·숫자. 실제 프로필 상태 유지 |
| Hero Match 시작 | 독자 시네마틱과 전역 UI의 타이밍 차이 | 시작 이미지·CTA·무드 보존, 기존 자산만 사용 |
| 질문/분석/영상 | 전용 모션과 공통 값이 분산 | 질문/결과 시간 공통화. 칭찬 프레임·배경·원본 무음 영상·끝부분 암전 보존 |
| 결과 버튼 | 두 주황 CTA 경쟁/동일한 사각형 반복 | 공식 사이트만 Primary, 공유/상세/재검사 Secondary, 메인 복귀 Ghost. SVG 아이콘 공통화 |
| About Your Type | 우측 빈 공간/영웅 설명과 사용자 설명 혼동 | 개인 응답 성격 분석을 별도 모듈로 추가. 추천 점수와 무관 |
| 국가 통계 | 로딩 중 표본 부족처럼 보임 | 실제 로딩 문구+스켈레톤, 서버 미설정·부족·오류 상태 구분. 가상 통계 없음 |
| 메뉴/모바일/팝업 | easing·hover·닫기 아이콘 분산 | 공유 easing·SVG·44px 아이콘 버튼, native semantic/ARIA 유지 |
| 펼치기/빈 상태 | 기능별 반복된 표현 | 기존 측정형 펼치기를 재사용, 공통 상태 색/표면. 불필요한 설명을 복원하지 않음 |

### 적용 파일 구조

- src/styles/designTokens.css: 기존 색·타입·간격 토큰에 weight/easing/시간/z-index 추가.
- src/styles/visualPolish.css: 기존 컴포넌트 skin 파일을 확장. 새 전역 override 파일을 복제하지 않았다.
- src/styles/filters.css, interactions.css, main.css: 변수 참조·focus·불필요한 일괄 brightness 정리.
- src/ui/motion.js: CSS 시간 값을 읽는 WAAPI 공통 인터페이스.
- src/ui/icon.js: 공유/복귀/재검사/외부 링크/복사/저장 등 18px 선형 SVG. 장식용 aria-hidden.
- src/ui/state.js: 실제 값을 만들지 않는 aria-hidden 스켈레톤.
- src/views/segmentedMotion.js: 기존 선택 상태를 따라가는 일시적인 장식 인디케이터. 라우팅/선택을 소유하지 않음.

## 토큰 정책

색: surface-page/card/inset/raised, text-primary/secondary/disabled, accent-primary/hover, border-subtle/control/hover, status-success/warning/error/info.
타입: page/section/card/body/label/meta/value, weight-label/body/heading/cta, heading/label tracking, 숫자 tabular-nums.
구조: space-1~6/section, control/card/panel radius, card/popup/dialog shadow.
레이어: base0/sticky20/popup80/tooltip90/dialog1000/cinematic2147483000. native popover/dialog의 top layer는 유지.

역할별 그래프 색, 공식 역할/등급 아이콘, TOP/HOT 특수 카드, 검사 칭찬 프레임은 별도 의미가 있으므로 같은 모양으로 덮지 않는다. 읽기 전용 카드를 클릭 카드처럼 올리지 않는다.

## 버튼과 입력

Primary는 기존 주황 그라데이션·Pretendard Variable 실제 800(기존 OFL 서브셋 재사용), Secondary는 다크 Surface/얇은 경계, Ghost는 투명/약한 강조, Icon은 최소44px이다. 원래 HTML button/a/select를 유지했다. native select를 가짜 div로 교체하지 않았다. 모바일 네이티브 선택기의 내부 애니메이션은 OS 소유이므로 강제하지 않는다.

공유 성공/취소/실패/미지원 대안은 이전 컨트롤러의 같은 경로를 유지한다. 메뉴/공유/국가 필터 클릭으로 결과 전체 DOM/점수/레이더/개인 분석을 재생성하지 않는다.

## 개인 성격 분석 확장

heroMatchPersonalityModel.js는 실제 답변의 행동5축과 일상 주도성2문항을 사용한다. 고정 영웅 프로필/메타/이미지/영상은 개인 설명에 관여하지 않는다. 5문장·개인 제목·태그4개, 중립적 낮음/중간/높음, KO/EN/JA. PC 두 열, 모바일 영웅 기본 유형→개인 설명→세 가지 특징. 자세한 실험은 HERO-MATCH-COVERAGE-AND-ACCURACY.md.

## 참고와 남은 한계

[넥슨 공식 사이트](https://overwatch.nexon.com/main)의 콘텐츠 그룹화·CTA 위계·짧은 상태 전환을 참고했으며 자산이나 구조를 복제하지 않았다. HOW는 대형 이벤트 랜딩보다 밀도 높은 데이터 플랫폼이므로 모션 강도는 낮췄다. 기존 Noto Sans KR 및 Pretendard를 재사용했고 외부 의존성/새 이미지/새 API를 추가하지 않았다.

개별 차트별 특수 모션과 특수 프레임을 전부 하나의 컨트롤러로 재작성하지 않았다. 사이트 전체의 언어와 토큰을 공유하되 기존 검증된 생명주기를 유지했다. 실제 모바일 Safari/저사양 GPU/네이티브 공유 시트, 실사용 RUM·INP는 별도 기기 검증이 남아 있다.

기존 세부 반응형 기록은 RESPONSIVE-UI-UNIFIED.md를 유지하며 이번 문서는 그 상위 공통 정책이다. 검증·변경 파일·성능 수치는 HOW-DESIGN-POLISH-QA.md 참조.
