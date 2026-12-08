# Hero Match 시네마틱 결과 전환 중복 노출 수정

2026-12-08 KST. 추천·프로필·공유·국가 통계·영상 파일은 변경하지 않는다.

## 실제 원인과 수정 전 재현

`heroMatchController.render()`는 onPrepare 시 `animate:false`로 결과를 최종 상태로 만들었다. 영상 오버레이는 이후 32ms 대기와 240ms 투명화 동안 이 완성 결과를 노출했다. 오버레이 제거 후 onComplete가 기존 resultMotion을 파괴하고 `animate:true`로 다시 생성해 영웅 opacity와 점수/레이더를 0으로 되돌렸다. 결과 재렌더 자체가 아니라 **준비 시 정적 최종 표시 → 오버레이 해제 → 뒤늦은 모션 초기화**가 원인이다. 공통 페이지 모션과 StageMotion의 중복 실행은 이번 재현의 원인이 아니었다(StageMotion은 시작 화면 전용).

실제 Chrome CSS/프레임 계측: 1440px 및 390px 양쪽에서 재현. 종료 이벤트 기준 약 549/556ms에 결과가 68.4%·영웅 opacity 1로 생성되고, 약 1001/984ms에 overlay가 사라진 뒤 0.0%·opacity 0으로 되돌아갔다. 네트워크/프레임 지연에 따라 시간은 달라지지만 순서 오류는 공통이었다. `.artifacts/result-handoff/before/`에 연속 PNG와 rAF timeline JSON을 저장했다. 재현은 실제 DOM/CSS 및 원본 clip URL을 사용하되 미디어 종료 이벤트를 제어 주입한 테스트다. 실제 영상 전체 자연 종료 녹화와 구분한다.

## 변경 구조

1. 원본 영상 0초·무음·전체 화면 및 마지막 구간의 기존 점진 암전을 유지한다.
2. ended 이후 full-black 완료를 기다린다. 타이머 끝에서는 transition을 0ms로 확정하여 실제 opacity도 1로 고정한다.
3. 결과 DOM이 **삽입되기 전에** 결과 모션을 생성한다. prepared 클래스는 visibility를 숨기고 하위 CSS 등장 모션을 0프레임에서 일시정지한다. 점수·막대·레이더도 시작 좌표로 준비한다.
4. 대표 이미지 decode를 기다린다. 실패는 기존 이미지 fallback을 사용하고, 지연은 1200ms deadline으로 제한한다. 새 이미지나 가상 결과는 생성하지 않는다.
5. 오버레이를 투명화하기 직전 onReveal에서 동일 resultMotion의 idempotent start()를 한 번 호출한다. 새 인스턴스를 다시 만들거나 수치를 재초기화하지 않는다.
6. 240ms 오버레이 해제 후 onComplete는 포커스 복원만 한다.

건너뛰기·load timeout·play rejection·media error는 즉시 full-black으로 진입한 뒤 같은 prepare→reveal→complete 경로를 사용한다. 따라서 과거 '즉시 제거' 대신 짧은 동일 handoff가 있다. decode가 무한 대기해도 암전은 고정되지 않는다. duplicate ended/skip은 prepare/reveal/complete를 반복하지 않으며, 페이지 이탈은 리스너/타이머/포털/스크롤 잠금을 해제하고 generation으로 이전 콜백을 무효화한다.

Reduced Motion은 기존대로 시네마틱을 건너뛰고 최종 결과를 표시한다. 공유 결과는 새 궁극기 영상이나 제출을 발생시키지 않는다. 언어 변경 시 같은 결과의 모션을 재생성하지 않고 기존 lastAnimatedResult 정책을 보존한다. 새 검사는 home/reset에서 해당 식별자를 초기화한다.

## 변경 파일

- src/controllers/heroMatchController.js: detached 준비, 이미지 준비 반환, onReveal 1회 시작, 완료 시 재생성 제거.
- src/views/heroMatchResultMotion.js: defer/start 수명주기와 이미지 decode 준비.
- src/views/heroMatchReveal.js: async 준비/deadline, 공통 handoff, onReveal 시점.
- src/styles/heroMatch.css: prepared 상태 숨김 및 CSS 모션 pause.
- tests/heroMatchCinematic.test.js: 이미지 지연·중복 종료·실패·destroy와 기존 영상 정책.
- tests/heroMatchResultHandoff.test.js: 삽입 전 초기 상태, start 중복 억제, 실제 값 복원, Reduced Motion.
- tests/heroMatchNavigation.test.js: 고정 700ms 즉시 제거 가정 대신 준비 및 handoff 완료 조건 확인.

행동 성향 감사 실험은 별도 문서 HERO-MATCH-BEHAVIOR-VALIDITY.md에 기록하며 운영 프로필과 알고리즘은 변경하지 않았다.

## 최종 검증 결과 및 한계

- 최종 소스 `npm test`: **592/592 통과**, 실패·건너뛰기 0.
- `npm run build`: 성공, 666개 정적 다국어 진입 페이지. 기존 bundle-size 안내 외 오류 없음.
- `npm run verify:pages`: 성공, 40개 로컬 참조 및 공유 메타데이터/이미지 크기 검증.
- `git diff --check`: 성공.
- 수정 후 1440px/390px 실제 Chrome 연속 프레임: 두 환경 모두 영웅 opacity의 완성→0 재초기화가 사라졌다. 처음 결과 노드가 관측된 시점은 full-black=1, prepared, opacity=0, 점수=0.0%였으며 이후 한 번만 증가해 68.4%와 최종 상태를 유지했다. 페이지 오류 0. `.artifacts/result-handoff/after/`에 16개 PNG/화면폭 및 rAF timeline JSON을 보존한다.
- 제어된 미디어 ended 이벤트를 사용한 실제 렌더링 검증이다. 54개 원본 영상을 모두 자연 종료까지 재생한 검증이나 실제 저성능 Android/iOS 검증은 수행하지 않았다. 이미지 무한 지연/실패·skip·중복 종료·destroy·Reduced Motion은 제어된 단위/회귀 테스트로 확인했다.
- 공유 결과의 KO/EN/JA·v1.0/v1.1 복원, 영상 생략, 저장 이미지 기능은 별도 브라우저 회귀 자료를 사용한다. 새 결과 제출을 하지 않는다.
- Commit/Push/공개 배포/원격 데이터 변경 없음.
