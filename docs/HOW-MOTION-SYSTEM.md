# HOW Motion System

2026-12-08 KST. 신규 라이브러리 없이 CSS Transition/Keyframes, WAAPI, 기존 IntersectionObserver/RAF를 재사용한다. View Transition API는 현재 라우터·스와이프와 겹칠 이점이 부족하여 추가하지 않았다. GSAP은 기존 시스템으로 요구를 충족하므로 의존성·번들·라이선스 변경을 만들지 않았다.

## 토큰

src/ui/motion.js의 deterministic 기본값과 designTokens.css의 --motion-* 선언은 테스트로 일치시킨다. CSS override는 ms/s를 읽으며 음수/잘못된 값은 안전한 기본값이다.

| 용도 | ms |
|---|---:|
| press/hover | 120/180 |
| tab/tooltip | 220/180 |
| disclosure/content | 300/280 |
| page enter/exit | 280/140 |
| swipe enter/exit | 270/160 |
| chart/result | 550/800 |
| question in/out | 190/110 |

enter는 cubic-bezier(.22,1,.36,1), exit는 (.4,0,1,1), state는 (.2,.7,.2,1)이다. 모든 모션에 같은 길이를 강제하지 않는다. 기존 헤더 순차 등장·영상 마지막 암전·긴 호흡형 광원은 각 기능의 고유 시간과 정책을 유지한다.

## 통합 위치

- pageTransition.js: 대상 시작 상태를 표시 전에 준비, 기존 DOM/scroll commit 이후 재생, 취소·실패 복구 유지.
- menuSwipe.js: 같은 라우터 링크로 이동, 동일 easing·스와이프 시간. 입력/차트/화면 가장자리 제외 정책 유지.
- expandableMotion.js: 실제 높이 측정/연속 반전/ResizeObserver/닫힘 시 inert와 focus 복구. 300ms 토큰 사용.
- contentMotion.js: 같은 결과 ID 집합은 다시 등장하지 않음. 새 결과만 280ms.
- chartMotion.js: 관측점과 SVG 데이터 좌표는 유지하고 trace reveal 550ms만 공통화. 기존 offscreen pause/완료값/같은 key 재개 유지.
- dashboardMapMotion.js: 기존 맵 이미지/본문 교체의 easing만 공통화.
- heroMatchQuestionMotion.js: shell/배경 고정, body만 110/190ms, 빠른 입력 잠금 및 취소 유지.
- heroMatchResultMotion.js: 800ms count/radar/bar 완료 시 실제 값을 복구. 결과 key가 같으면 재실행하지 않음.
- segmentedMotion.js: 클릭 전후 기존 aria 선택 위치를 읽어 220ms transform/opacity 장식 이동. 선택/route/입력은 기존 컨트롤러 소유. 종료/취소 시 overlay 제거, hashchange/pagehide/visibility/reduced-motion/HMR 정리.

## Hero Match 전용 확장

칭찬 프레임은 이동하는 밝은 점 대신 4.9/5.8/6.7초의 낮은 opacity 호흡, 선택은650ms 금빛 변화이다. 원본 무음 영상0초→실제 ended, 종료 약1초 전부터 암전→완전 검은 상태에서 결과 준비→결과 모션을 유지한다. 공유/재검사/페이지 이탈의 타이머·media·scroll lock 정리도 유지한다.

개인 성격 분석은 기존 result 최초 진입 클래스에만 550ms/120ms 지연의 미세 Fade-up을 사용한다. 나라 필터·공유 같은 버튼에서 재실행하지 않는다.

## 접근성과 성능

데이터 상태 전환과 장식 모션을 분리한다. reduced motion은 즉시 최종값, 선/막대/문구는 유지한다. 새 스켈레톤은 opacity만 움직이며 허위 값/추가 지연 없음. tooltip도 같은 토큰을 쓰며 수치를 보간하지 않는다. 고정 FPS 타이머/전역 무한 RAF/JS 프레임별 랜덤 계산을 추가하지 않았다.

주의: 기존 SVG plot의 짧은 clipPath 애니메이션과 측정형 height 펼치기는 목적상 transform만으로 대체하지 않았다. 실제 그래프 값·사용자 읽기 순서를 유지하는 것이 우선이다.

검증 자료와 물리 기기에서 남은 항목은 HOW-DESIGN-POLISH-QA.md.
