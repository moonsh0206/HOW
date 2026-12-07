# Hero Match 최종 문장·브랜딩·공유 개선 — 2026-12-07

## 변경 이유와 구현

기존 분석 모듈은 `~하기` 형태의 키워드를 조사·어미와 연결하여 문장을 만들었다. 이 때문에 “하기 쪽”, “하기에 무게” 같은 번역투가 발생했다. 새 `heroMatchNarratives.js`는 11축마다 낮음(≤35), 중간(35–65 사이), 높음(≥65)의 완성형 KO/EN/JA 문장을 제공한다. 선택지 문구를 문장에 끼워 넣지 않는다. 중립값은 상황에 따른 조절로 설명한다.

영웅 프로필의 기본 유형을 명시하고, 실제 응답 분석과 분리했다. 사용자와 영웅의 벡터가 다른 경우 영웅 특성을 사용자 성격으로 단정하지 않는다. 세 가지 특징은 응답의 중립점에서 떨어진 축을 동일한 결정론적 규칙으로 선택하며, 낮은 값도 신중함·안정적인 위치·독립적인 역할 등의 선호로 표시한다. 짧은 특징 이름과 축별 아이콘, 완성형 문장 카드로 구성했다. 상단 TOP 3는 수치, 아래 카드는 해석이라는 역할을 유지한다.

PC 특징 카드는 3열, 모바일은 1열이다. 유형 설명의 읽기 너비를 제한하고 플레이 스타일과 함께하는 방식을 별도 영역으로 나눴다. 기존 상단 통합 패널과 영웅 이미지 마스크, 실제 좌표 레이더 모션을 유지했다. 카드 모션은 기존 결과 진입 모션에만 연결되며 공유·즐겨찾기 조작은 DOM을 교체하지 않는다.

한국어 사용자 표시명을 **나만의 영웅 찾기**로 통일했다. `index.html`, KO 번역 및 Hero Match 번역을 수정했으며, 기존 동적/정적 SEO 생성기는 같은 nav 번역 키를 사용한다. URL·문항 코드·저장 키는 변경하지 않았다. EN/JA 명칭은 유지했다.

분석 화면은 “당신의 영웅을 찾고 있습니다 / Finding your hero / あなたに合うヒーローを探しています”와 짧은 보조 문구, 산세리프 타이포그래피 및 장식 인디케이터로 구성했다. 가짜 진행률과 새 네트워크 요청은 없으며 기존 대기 시간도 늘리지 않았다. Reduced Motion에서는 장식 모션을 중단한다.

## 공유 점검과 수정

- 기존 공유 URL이 현재 origin을 그대로 사용하여 localhost를 공유할 수 있었다. 루프백 개발 호스트는 공개 사이트 origin(기본 https://moonsh0206.github.io)과 Pages 기본 `/HOW/`를 사용한다. 공개 origin의 기존 BASE_URL/언어 경로는 유지한다. 개발 시 VITE_SITE_ORIGIN 설정도 재사용한다.
- 응답 16자리 공유 코드와 기존 URL 호환성은 유지한다. 공유된 결과는 별도 컨텍스트에서 결정론적으로 복원되며 자동 국가 통계 제출을 하지 않는다. 선택 응답이 링크에 포함된다는 고지는 유지했다.
- Clipboard 성공 피드백, 권한 거부 시 선택 가능한 URL 입력 fallback을 유지한다. navigator.share 지원 시에만 사용자 클릭에서 호출하며 AbortError는 취소로 처리한다.
- 기존 모든 실패가 “직접 복사”로 처리되던 문제를 수정했다. 이미지 실패는 KO/EN/JA 전용 이미지 저장 오류로 안내한다.
- PNG는 1200×630, 영웅/유형명·적합도·HOW 브랜드에 응답 기반 특징 3개를 추가한다. 폰트 준비를 기다린 후 생성한다. 외부 게임 아트나 CORS 우회 없이 HOW 텍스트·도형만 사용한다. 모바일 다운로드 동작은 브라우저 기능에 따르며 네이티브 사진 앱 저장을 보장하지 않는다.

## 변경 파일

- `src/data/heroMatchNarratives.js`: 축/구간/언어별 완성형 문장과 특징 이름.
- `src/models/heroMatchAnalysisModel.js`: 표시 분석 생성만 변경. 추천 점수는 별도 원본 도메인에 유지.
- `src/views/heroMatchResultView.js`: 특징 카드, 기본 유형 라벨, 읽기 구조, 공유 아이콘.
- `src/styles/heroMatch.css`: 특징 카드·유형 리포트·분석 화면 반응형 스타일.
- `src/controllers/heroMatchController.js`: 분석 화면 구성, 이미지 실패 안내 분리.
- `src/services/heroMatchShare.js`: 공개 공유 URL 및 실제 PNG 생성 개선.
- `src/i18n/heroMatch.js`, `src/i18n/ko.js`, `index.html`: 서비스명·분석/오류/섹션 표시 문구.
- `tests/heroMatchFinal.test.js`: 공개 URL, 기존 BASE 경로, 54개 프로필 및 3개 언어의 문장 정합성 회귀 테스트.

## 보호 범위

16문항/64선택지/응답 벡터/11축/60:40, 영웅 프로필과 매칭 알고리즘은 변경하지 않았다. Meta v2.2·수집 파이프라인·관측·전장 추천·국가 통계 저장 정책 및 API는 그대로다. 기존 미커밋 변경을 보존했고 Commit/Push/배포/원격 데이터 변경을 실행하지 않았다.
## 검증 결과

- 전체 `npm test`: **542/542 통과**. 최종 문장 다듬기 후 관련 분석·공유 URL·컨트롤러 테스트 **8/8 통과**. 기존 점수 회귀 검증은 1,024개 응답 조합을 포함한다.
- `npm run build`: 통과. 기존 500KB 초과 청크 경고는 남아 있다. `npm run verify:pages`: `/HOW/` 기준 26개 자산 검증 통과. 정적 페이지 제목은 변경된 KO nav 키를 재사용한다.
- Chrome PC/모바일 터치 에뮬레이션: 320/375/390/430/768/1024/1440/1920 × KO/EN/JA **24조합**. 특징 카드 3개, 한글 메뉴명, 가로 넘침 없음, JS 오류 없음 확인. 최종 문장/짧은 로딩 모션 수정 후 390/1440 × 3언어를 재검증했다.
- 일반 모션 검사 완료 흐름: 390px KO/EN/JA와 1440px KO에서 16문항 완료 → 분석 화면 → 결과를 확인했다. 기존 650ms 분석 시간은 유지했고 등장만 180ms로 완료하여 남은 시간 동안 문구를 읽을 수 있게 했다. 가짜 퍼센트 없음, 동일 응답 결과 정크랫 72.0% 유지.
- 실제 Clipboard API로 링크 복사 및 읽기 성공 확인. 로컬 origin이 아닌 공개 Pages/언어 경로/16자리 코드 확인. 권한 거부는 선택 가능한 입력란 fallback으로 확인했다.
- 새 브라우저 컨텍스트에서 링크의 로컬 미러 경로를 열어 영웅명·적합도·두 레이더 좌표가 같음을 비교했다. 공개 원격 배포는 하지 않았으므로 새 빌드가 실제 공개 Pages에 반영되었다고 주장하지 않는다. 공유 결과의 제출 버튼 비활성 및 자동 집계 없음 유지.
- Web Share API 성공과 AbortError 취소 분기를 **브라우저 stub**으로 검증했다. 지원하지 않을 때 실제 Clipboard fallback을 확인했다. 물리 스마트폰의 OS 네이티브 공유 패널은 **미검증**이다.
- 세 언어에서 실제 다운로드 이벤트로 PNG 파일을 저장하고 PNG 시그니처·1200×630 헤더를 검사했다. KO/JA 이미지의 글꼴·본문과 해상도를 육안 확인했다. 외부 영웅 이미지 없이 텍스트/도형만 렌더링했다. Canvas 생성 실패의 안내 분기도 모의 검증했다.
- 공유·저장·취소 후 기존 결과와 레이더 DOM이 유지되며 모션 재실행 없음 확인. Reduced Motion 조합에서는 정적 최종 결과와 레이더 좌표를 사용한다.

## 증거 파일

- 수정 전 PC/모바일: `.artifacts/hero-match-final/1440-before.png`, `390-before.png`.
- 수정 후: `.artifacts/hero-match-final/after/1440-ko-result.png`, `390-ko-result.png` (EN/JA도 동일한 파일명 규칙).
- 분석 화면: `after/390-ko-analyzing.png`, `390-en-analyzing.png`, `390-ja-analyzing.png`, `1440-ko-analyzing.png`.
- 실제 공유 PNG: `after/share-ko.png`, `share-en.png`, `share-ja.png`.
- 브라우저 체크: `after/checks.json`, `final-touchup-checks.json`, `loading-checks.json`, `share-checks.json`.
- 실행 로그: `.artifacts/hero-match-final/tests.log`, `targeted-final.log`, `build-final.log`, `pages-final.log`, `diff-check.log`.

## 남은 확인 사항

물리 iOS/Android의 네이티브 공유 UI와 사진 보관함 저장 동작은 실기기에서 확인해야 한다. 현재 통계 서버 연결 준비 상태는 기존 그대로이며, 이번 변경으로 원격 D1/국가별 통계 제출을 실행하지 않았다. 템플릿의 문법·점수 구간 검증은 심리학적 타당성 검증과 다르다.
최종 확인: `git diff --check` exit 0. 새 브라우저 컨텍스트의 공유 결과 새로고침 뒤에도 동일 영웅이 복원되는 것을 추가 확인했다. 최종 `build-final.log`, `pages-final.log`, `touchup.log`, `loading-final.log`, `share-final.log`는 모두 성공 종료했다. 마지막 문장 및 로딩 모션 조정 이후의 PC/모바일 결과·로딩 화면과 공유 PNG로 증거 파일을 갱신했다.
