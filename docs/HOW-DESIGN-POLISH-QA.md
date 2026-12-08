# Unified Design System / Hero Match 최종 QA

작업일: 2026-12-08 KST. 로컬 구현·검증 기록이며 공개 배포를 뜻하지 않는다. 기존 미커밋 변경을 보존했다.

## 실제 구현 완료

1. 기존 디자인 토큰 확장: 색/상태/타입/간격/그림자/시간/easing/z-index.
2. 기존 visualPolish/interactions/filters를 확장하여 Primary/Secondary/Ghost/Icon, 입력 focus, 카드 위계/툴팁/상태를 공통화. 별도 프레임워크/중복 스타일 파일을 만들지 않았다.
3. CSS 기반 WAAPI timing 모듈과 기존 모션 7개 이상 통합. 기존 취소/scroll/ARIA/데이터 생명주기는 보존.
4. 역할 선택 장식 인디케이터, 초기 loading skeleton, 상태 구분, 선형 SVG 아이콘.
5. Hero Match 결과에서 공식 사이트만 주황 Primary. 공유/상세/재검사는 보조, 메인 복귀는 Ghost. 상단 즐겨찾기 제거 유지, 다른 즐겨찾기 보존.
6. 개인 응답 기반 성격 해석: 행동5축/일상 주도성2문항, 제목/5문장/태그4개, KO/EN/JA, PC 두 열/모바일 순서. 기존 특징 카드의 문장을 그대로 복사하지 않는다.
7. 10만 균등 표본+별도 층화4000+앵커16+목표 탐색/48,000 민감도 사례. 추천 계산/프로필/문항 점수 변경 없음.

## 검증 완료

- npm test: **574/574 통과**, 0실패. .artifacts/unified-design/full-tests-final.log
- npm run build: 성공, 666 localized entry points. build-final.log
- npm run verify:pages: 성공, /HOW/, 34 local assets. pages-final.log
- git diff --check: 0. CRLF 경고는 core.safecrlf=false로 분리 확인.
- 320/375/390/430/768/1024/1440/1920 × KO/EN/JA × 주요8경로: **192조합**, 가로 넘침 없음. API는 조건 일치하는 보관 응답만 사용하고 나머지는 미제공/실패로 재현했다.
- 최종 문구까지 반영한 같은24조건의 주요5경로 재확인. 개인 영역 PC 좌우/모바일 세로 순서와 각5문장/태그4개 확인.
- PC1440/모바일390에서 검색중 스켈레톤→실제 보관 결과→프로필→오류, 키보드 focus, 콤보박스 Escape, 브라우저 뒤/앞 및 메뉴 반복을 실행했다.
- PC/모바일 일반 모션: 실제 필터 인디케이터 중간 프레임, 차트 포인트 focus 툴팁, 티어 팝업, 16문항→실제 공식 영상→끝부분 암전→결과→clipboard 공유, reduced motion 재검사. pageerror 0.
- 동일 추천 영웅의 상이한 응답쌍3개 × 2폭 × 3언어 **18사례**. 설명은 달랐고 영웅명·적합도·버전은 production 계산과 일치.
- 모든54명의 유효 1위 응답을 실제 production 함수로 독립 확인. 프로필 순서를 뒤집거나 그림/영상/티어/즐겨찾기 메타데이터를 제거해도 추천이 같음을 테스트.

초기 일반 모션 QA는 headless native share 분기로 인해 성공 상태를 기다리다 중단되었으나, 미지원 환경 분기를 명시해 실제 clipboard로 다시 검증했고 최종 motion/checks.json을 생성했다. 이는 앱 타이머를 추가해 해결한 것이 아니다.

## 성능 — 측정한 것과 측정하지 않은 것

동일 로컬 Chrome/보관 API 응답의 초기 Find Your Hero, viewport별 단일 측정이다. 실제 이미지/폰트 네트워크와 시스템 부하 영향이 있고 후반에는 병렬 QA가 실행됐다. 속도 향상의 인과관계나 실제 사용자 지표라고 주장하지 않는다.

| viewport | LCP 전→후 | CLS 전→후 | Long Task 전→후 | resource 수 |
|---|---|---|---|---|
| 390px | 1028 → 736ms | 0.00000 → 0.00000 | 3 → 3 | 79 → 79 |
| 1440px | 572 → 592ms | 0.05075 → 0.00283 | 2 → 1 | 79 → 79 |

번들: 원본 bytes 및 gzip(bytes). 기존 큰 chunk 경고는 남아 있다. 새 외부 라이브러리/폰트/이미지는 추가하지 않았다.

| 종류 | 전 원본 | 후 원본 | 증가 | gzip 전→후 |
|---|---:|---:|---:|---:|
| .js | 896473 | 911835 | +15362 | 281670 → 287205 |
| .css | 253629 | 262188 | +8559 | 47144 → 48971 |

필터 클릭→다음 rAF 한 번의 측정: 390px 37.3ms, 1440px 30.6ms. 공식 INP가 아니다.

12회 왕복(24회 메뉴 이동), 측정 전에 CDP GC를 실행한 JS heap/DOM:
- 390px: 7905065 → 8262931 bytes, DOM 3314 → 3313.
- 1440px: 7868344 → 8254844 bytes, DOM 3312 → 3311.
단기 관측에서 DOM 누적은 없었지만 heap 변화에는 캐시/렌더러 준비도 포함된다. 장기 누수가 없다는 증명은 아니다. 반복5회 main-route 관측에서는 추가 API 요청0이었다. 60fps/실제 INP/GPU/배터리 수치를 측정했다고 보고하지 않는다.

## 미완료·미검증·후속

- 물리 iOS Safari/Android/저사양 GPU, 실제 OS 공유 시트 및 장시간 메모리 검증.
- 실사용 RUM·INP, 다회 표본 cold/warm 네트워크의 성능 유의성 검증.
- 실제 모스트/선호 영웅/만족도 평가. 합성 분포를 추천 정확도라고 표현하지 않는다.
- 거리·공격성 단일 문항과 adapt 복합 측정의 문항 개정 비교 실험. 운영 공식은 유지한다.
- 공식 기술 운용과 편집 프로필 수치의 주관적 정밀도 재검토. 저장된 공식 응답의 ID/역할/유효값 검증과 구분한다.
- native select 내부 모션/플랫폼별 포커스는 브라우저/OS 정책을 유지했다. 모든 요소를 커스텀 div로 바꾸지 않았다.

## 이번 단계에서 수정·추가한 파일

기존 dirty 파일 모두를 이번 단계의 수정으로 간주하지 않는다. 이전 v1.1/전적 검색/시네마틱/공유/worker 변경은 보존했다. 이번 단계:

- src/styles/designTokens.css, visualPolish.css, filters.css, interactions.css, main.css, heroMatch.css
- src/ui/motion.js, icon.js, state.js
- src/views/segmentedMotion.js, pageTransition.js, menuSwipe.js, expandableMotion.js, contentMotion.js, chartMotion.js, dashboardMapMotion.js
- src/views/heroMatchQuestionMotion.js, heroMatchResultMotion.js, heroMatchResultActions.js, heroMatchResultView.js, heroMatchGlobalView.js
- src/views/playerSearchView.js, heroMapRecommendationView.js, metaDashboardView.js, tierReasonView.js
- src/main.js, src/i18n/heroMatch.js
- src/models/heroMatchAnalysisModel.js, heroMatchPersonalityModel.js
- scripts/analyze-hero-match-coverage.js
- tests/unifiedDesign.test.js, heroMatchPersonality.test.js
- docs/HOW-UNIFIED-DESIGN-SYSTEM.md, HOW-MOTION-SYSTEM.md, HOW-DESIGN-POLISH-QA.md, HERO-MATCH-COVERAGE-AND-ACCURACY.md
- docs/RESPONSIVE-UI-UNIFIED.md 링크 추가、docs/qa/hero-match/coverage-accuracy.json, unified-design-qa.json

## 검증 자료

- before/: 공통 적용 전 390/1440 주요 페이지·초기 성능.
- after/: 192조합/검색중·결과·프로필·오류 및 checks.json.
- final/: 최종24조건/개인 분석 언어별 이미지 및 checks.json.
- motion/: 인디케이터/차트·팝업/영상·암전·공유/공식 사이트 참고와 checks.json.
- personality/: 동일 영웅의 응답 A/B 및 18사례 checks.json.
- viewport/390-personality.png, viewport/1440-personality.png: 최종 일반 viewport 캡처.

위 폴더는 모두 .artifacts/unified-design 아래이다. 긴 element 캡처의 일부는 viewport 밖 fixed skip-link가 합성되는 Chrome 촬영 특성이 있었다. 실제 bounding rect는 y=-64/bottom=-16이며 focus=false로 확인했고, 앱의 접근성 링크를 숨기는 변경 없이 일반 viewport 캡처도 별도로 남겼다.

개발 원칙/모션/알고리즘 해석은 각각 HOW-UNIFIED-DESIGN-SYSTEM.md, HOW-MOTION-SYSTEM.md, HERO-MATCH-COVERAGE-AND-ACCURACY.md 참조. Commit/Push/공개 배포/원격 데이터 변경 없음.
