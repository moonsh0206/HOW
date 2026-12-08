# Hero Match 결과 버튼·공유 접근성·프레임 발광 개선

2026-12-08 KST, 최신 로컬 working tree 기준. 기존 미커밋 변경을 보존했다.

## 결과 상단 버튼

1행: 검사 다시하기 / 검사 메인으로
2행: 영웅 자세히 보기 / 결과 공유하기
3행: 오버워치 하러 가기(두 열 전체 폭)

상단 즐겨찾기만 제거했다. 다른 영웅 목록/상세의 즐겨찾기는 변경하지 않았다. 상단 action 영역은 minmax(0,1fr) 두 열 Grid, 8px gap, 46px 이상 버튼, 동일 모서리로 정렬한다. 긴 KO/EN/JA 텍스트는 줄바꿈하며 전체 너비 CTA는 기존 Pretendard Variable 실제 800/오렌지/shine/press 스타일을 재사용한다. 빈 피드백 영역은 공간을 차지하지 않는다.

상·하단 공식 사이트 링크는 heroMatchResultActions.js의 단일 함수로 생성한다. KO는 https://overwatch.nexon.com/, EN은 https://overwatch.blizzard.com/en-us/, JA는 https://overwatch.blizzard.com/ja-jp/. target=_blank, rel=noopener noreferrer. 아이콘은 hover 시 미세 이동하며 reduced motion에서는 정지한다.

## 공유

상·하단 data-match-action=share는 기존 컨트롤러의 같은 share() 경로를 사용한다. 네이티브 공유 지원 시 navigator.share를 호출하며 payload에 추천 영웅/소수 첫째 자리 적합도/전체 알고리즘 버전과 해당 버전 결과 코드를 담는다.

- 성공: 공유 완료/링크 복사/이미지 저장 상태를 구분한다.
- 취소: AbortError는 실패와 구분한다.
- 실패: 오류 안내와 링크 복사·PNG 저장 대안을 제공한다. 수동 복사 URL도 표시한다.
- 미지원: 즉시 링크 복사를 시도하고 상단에 복사/이미지 저장을 제공한다. 하단은 이미 존재하는 복사/저장 버튼을 재사용하여 중복 버튼을 추가하지 않았다.
- clipboard 미지원/거절 시 입력 필드만 표시하며 강제 focus/select/scroll 이동하지 않는다.
- 네이티브 공유 중 상·하단 공유/복사/저장 버튼을 잠가 중복 호출을 막는다.
- 실제 누른 영역만 aria-live=polite, 다른 영역은 off로 두어 중복 낭독을 방지한다.
- 결과 DOM을 재생성하거나 상태를 저장하지 않는다. share는 검사 완료/통계 제출을 호출하지 않는다. 늦게 끝난 공유는 검사 다시하기 이후의 새 상태를 갱신하지 않는다.

하단의 기존 공유 영역과 PNG 카드 생성기는 유지했다. 공유 링크를 실제 공개 사이트에서 복원하는 최종 배포 상태는 이번 로컬 작업의 검증 범위가 아니다.

## 프레임 발광

변경 전 실제 빌드에서 PC/모바일 4개 시점을 촬영했다. strokeDashoffset이 계속 변해 밝은 짧은 선의 이동 경로가 눈에 띄었다.

변경 후:

- 순환 dash/keyframe을 제거했다. runner와 선택 레이어는 dash 없이 전체 프레임으로 그린다.
- 외곽의 밝기는 5.8초, 안쪽은 6.7초, 모서리 장식은 4.9초. 서로 다른 음수 delay와 ease-in-out으로 낮은 opacity 범위만 변화한다.
- 선택 시 전체 프레임에 650ms의 약한 황금색 변화가 나타났다가 청록으로 복귀한다. 회전·이동 광점·강한 플래시 없음.
- 첫 검사 진입 때의 프레임 형성은 유지한다. 이후 문항 전환은 동일 프레임/배경 DOM과 기존 질문 body 모션을 사용한다.
- reduced motion에서는 정적 이중 프레임을 유지하며 지속 발광을 정지한다. 기존 visibility/IntersectionObserver 일시정지·선택 RAF/타이머 cleanup을 유지한다.
- 새 라이브러리/이미지/네트워크/JS 반복 타이머를 추가하지 않았다. 동적 blur/box-shadow 애니메이션 없음. 실제 모바일 GPU/배터리 사용량은 물리 기기에서 측정하지 않았다.

참고한 OW1 칭찬 카드 화면은 이전 기술 노트의 실제 스크린샷과 동일하다. 원본 스크린샷을 앱에 넣지 않았다.

## 보존한 기능

Hero Match v1.1 점수/16문항/11축/영웅 프로필/레이더/추천 이유/핵심 성향, 궁극기 원본 재생 및 끝부분 암전, 검색 페이지와 공유하는 질문·결과 배경, 국가별 집계, Meta v2.2 및 수집 v3는 변경하지 않았다.

## 변경 파일

- src/views/heroMatchResultActions.js: 공유 버튼·피드백·공식 링크의 공통 생성
- src/views/heroMatchResultView.js: 상단 버튼 3행, 하단 공통 로직 재사용
- src/controllers/heroMatchController.js: 공유 상태/중복 호출/실패 대안/늦은 응답 방지
- src/i18n/heroMatch.js: KO/EN/JA 공유 상태 문구
- src/styles/heroMatch.css: 버튼 Grid 및 부드러운 발광
- tests/heroMatchResultActions.test.js: 신규 회귀 테스트 6개
- tests/heroMatchView.test.js, tests/heroMatchUX.test.js: 제거된 상단 즐겨찾기 기대를 공유 버튼 기준으로 수정

## 테스트

전체 npm test 565/565 통과. 하단 대체 버튼 중복 제거 이후 관련 17개 재검증 통과.
npm run build 성공(666개 localized 진입점), npm run verify:pages 성공(/HOW/, 34 local assets).
git diff --check 통과. 기존 큰 번들 안내는 남아 있다.

실제 브라우저 최종 기록은 .artifacts/match-result-actions/after/checks.json에 보관한다. Desktop Chrome과 터치/모바일 viewport 에뮬레이션을 사용했다. 네이티브 공유 성공/취소/실패는 API 모의이며 실제 OS 공유 시트 테스트가 아니다. 링크 복사와 PNG 다운로드 및 공식 사이트 새 탭 이동은 실제 브라우저에서 실행한다.

변경 전: .artifacts/match-result-actions/before/
변경 후: .artifacts/match-result-actions/after/

Commit/Push/배포 및 원격 데이터 변경 없음.

## 최종 브라우저 결과

- 320/375/390/430/768/1024/1440/1920 × KO/EN/JA 24조합: 가로 넘침 없음, 3행 정렬 및 마지막 CTA 전체 너비, 최소 44px 터치 영역 통과.
- 390/1440: 실제 clipboard 복사 및 PNG 다운로드 성공. 공유 전후 스크롤 위치와 결과·레이더 DOM 동일. 네이티브 공유 성공/취소/실패는 mock API로 재현.
- KO 공식 링크 새 탭 실제 이동 결과: https://overwatch.nexon.com/main. window.opener=null 확인. EN/JA는 생성 URL/target/rel을 회귀 테스트로 확인했고 실제 외부 페이지 로드는 별도 실행하지 않았다.
- PC/모바일 프레임 8개 시점: strokeDashoffset은 모두 0px, dash는 none. opacity만 약 0.10~0.27에서 변화. 모서리/내부 프레임도 서로 다른 주기로 명암 변화.
- Reduced Motion: 외곽·안쪽·모서리의 animationName 모두 none. 답변 후 650ms 금색 효과가 종료된 뒤 opacity=0 복귀 확인.
- 브라우저 pageerror 0건. 물리적 휴대폰 공유 시트/GPU/배터리는 미검증.

정량 기록: docs/qa/hero-match/result-actions-frame-checks.json.

화면 비교:
- 이전 결과: .artifacts/match-result-actions/before/1440-result.png
- 변경 결과: .artifacts/match-result-actions/after/1440-ko-hero.png
- 모바일 버튼: .artifacts/match-result-actions/after/390-ko-actions.png
- 공유 대안: .artifacts/match-result-actions/after/390-share-fallback.png
- 이전 모션 연속 프레임: before/390-frame-0~3.png, before/1440-frame-0~3.png와 frame.json
- 변경 모션 연속 프레임: after/390-frame-0/2/4/6.png, after/1440-frame-0/2/4/6.png와 checks.json
- 선택 효과: after/390-soft-gold.png, after/1440-soft-gold.png
