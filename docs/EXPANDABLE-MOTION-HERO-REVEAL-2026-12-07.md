# HOW 공통 펼치기 모션 · Hero Match 결과 공개 (2026-12-07)

## 구현 범위

기존 native details/summary와 버튼 상태 모델을 유지하고, 실제 시작/끝 높이를 측정하는 공통 Web Animations 유틸리티를 추가했다. 임의의 큰 max-height는 사용하지 않는다. 높이는 300ms cubic-bezier(.22,1,.36,1), 내부 콘텐츠는 5px/opacity 전환이다. 종료 후 height/overflow/애니메이션을 해제하여 auto 높이로 복구한다. 역방향 클릭은 현재 표시 높이부터 전환하고, 닫히는 콘텐츠는 inert로 보호한다. 포커스가 닫히는 본문 안에 있으면 summary로 이동한다. 초기·언어·데이터 갱신의 programmatic open은 다시 애니메이션하지 않는다.

하나의 문서 이벤트 위임이 이후 생성되는 details에도 적용된다. 제거/숨긴 페이지, pagehide, Reduced Motion 변경 시 활성 모션을 정리한다. 콘텐츠 resize/추가 시 고정된 중간 높이를 해제하여 실제 콘텐츠가 잘리지 않게 한다. WAAPI 미지원·Reduced Motion은 즉시 기존 정상 상태로 전환한다.

## 전수 조사 목록

| 위치 | 실제 컴포넌트 | 적용/구분 |
|---|---|---|
| 영웅 상세 패치 | hero-patch-more, hero-patch-mode | 공통 native details |
| 패치 카드 전체 추가 내역 | patchDisclosure.js / hero-patch-body | 기존 버튼 상태 보존 + 공통 높이 모션 |
| 카운터/시너지 이유 | counterView.js, synergyView.js / counter-explanation | 공통 native details |
| 영웅 기술 영상 | heroDetailView.js / ability-video | 공통 native details; 기존 영상은 사용자가 재생 |
| 기술/특전 긴 문장 | compactText.js | 기존 clamp 클래스/모바일 정책 + 실제 wrapper 높이 |
| 특전 오류 연결 정보 | perkStatisticsView.js details | 공통 native details |
| 플레이어 영웅별 통계 | playerDashboardView.js details[data-player-hero] | native; 기존 keyed open 복원 정책 유지 |
| Hero Match 근거/레이더 값/국가 건수 | match-fit-detail, match-radar-details, match-country-counts | 공통 native details |
| 대시보드/통계 모바일 추가 필터 | compact-advanced | 기존 필터와 native 상태 보존 |
| 대시보드 분석 상세 | insight-details | native; 모바일 상태 보존 |
| 대시보드 영웅 순위 더보기 | dashboard-rank-more | 기존 행 표시 클래스 + 공통 높이 모션 |
| 대시보드 패치 요약 | patchNoteView.js details | 공통 native details |
| 티어 선정 근거 | tier-tooltip popover | 아코디언이 아닌 팝오버. 기존 포커스/닫기 정책 유지 + 180ms fade |
| 추천 전장 정보 아이콘 | hero-maps-help | native semantics. absolute 도움말은 문서 높이가 변하지 않으면 높이 모션 생략 |
| 콤보박스·모달·라우팅 탭 | filterCombobox / dialog / Hash Router | 펼치기 컨테이너가 아니므로 기존 기능 유지 |
| 검색 결과 더보기 | playerSearchController/View | 비동기 페이지 추가. 기존 행 재사용, 신규 행만 220ms 등장; 중복 more 요청 방지 |

검색 결과는 같은 언어에서 기존 ID prefix가 유지되면 동일 DOM을 재사용한다. 즐겨찾기·이름·공개 상태·등급은 필요한 내부 값만 갱신한다. 새 질의/작아진 목록/언어 변경은 기존 렌더 경로를 사용한다. API·캐싱·응답 중복 제거 정책은 바꾸지 않았다.

## 결과 공개

결과 제목은 KO **나에게 잘 맞는 영웅**, EN **A hero that fits you**, JA **あなたに合うヒーロー**이다. 메뉴명과 분석 문구는 유지한다. 공유 메시지도 새 결과 제목을 사용하며, 이전 응답 코드·공유 링크 형식은 유지한다.

신규 검사 마지막 응답 → 기존 알고리즘 계산 → 기존 650ms 분석 화면 → 검증된 궁극기 영상 또는 짧은 영웅 이미지 공개 → 기존 결과/적합도/레이더 모션 순서다. 모델 점수와 결과 ID/국가 통계 제출 정책은 변경하지 않았다. 공유 링크·동일 결과 재진입에서는 공개 연출을 실행하지 않는다.

기존 RoutingController의 **동일 heroDetailService 인스턴스**를 재사용하여 24시간 캐시와 진행 중 Promise를 공유한다. 검증된 영웅 1명만 분석 중 조회하며, 미검증 영웅은 조회하지 않는다. 배열 순서나 번역된 이름이 아닌 공식 기술 아이콘의 정확한 fingerprint와 현재 응답 MP4 URL을 함께 비교한다. 일치하지 않으면 이미지 fallback이다. 영상은 공식 CDN을 브라우저가 직접 읽고, 프록시·CORS 우회·로컬 MP4 파일·자체 서버 업로드는 없다.

### 실제 검증한 영상

- 아나: 0.1–3.8초. 나노 강화 장면 확인. 원본 길이 약 3.94초.
- 겐지: 0.3–4.8초. 용검 장면 확인. 원본 길이 8.3초.
- 정크랫: 2.1–6.6초. 타이어 생성/조종 장면 확인. 원본 길이 약 6.87초.

저장된 응답과 현재 정크랫 실제 KO 응답 모두 RIP타이어의 WebM이 **MeiIceWall** 파일을 가리켰다. 새 공개 연출은 이 WebM을 사용하지 않고, 실제 확인한 MP4만 사용한다. 기존 상세 기술 데이터 자체를 임의 수정하지 않았다.

**전체 54명 중 3명만 실제 영상 구간 검증을 완료했다.** 나머지 41명은 명시적으로 식별한 기술의 MP4 참조는 있으나 짧은 공개 구간이 미검증이며, 10명은 궁극기 식별 검토 대기다. 이 51명은 영상 미제공이라고 단정하지 않고 해당 영웅 이미지로 공개한다. 모든 영웅 영상을 미리 내려받거나 임의 시작 시각을 공통 적용하지 않았다.

### 제어·접근성·예외

- muted/defaultMuted, playsinline, loop=false, object-fit:contain. 전체화면 강제 없음.
- 결과 바로 보기 버튼 항상 표시, 최소 44px. 클릭 즉시 최종 결과.
- API 응답 대기 상한 1.3초, 미디어 시작 대기 상한 1.8초, 공개 전체 상한 5.5초. 정상 재생 구간은 영웅별 3.7–4.5초 + 200ms fade이다.
- 첫 콜드 검증에서 짧은 미디어 제한으로 안전하게 결과로 넘어가는 경우를 확인한 뒤, 시작 상한만 1.8초로 보정했다. 느린 연결에서는 여전히 결과 우선 fallback한다.
- load/error/play rejection/ended/timeupdate/시간 상한 모두 결과 확인을 막지 않는다.
- Reduced Motion, Save-Data 및 slow-2g/2g는 영상과 추가 영웅 상세 요청을 생략한다.
- 메뉴 이동, 재검사, 공유 코드 변경, 언어 변경, 비활성 탭에서 재생/이벤트/타이머/src를 정리한다. 늦은 공유 서비스 응답은 generation/disposed 검사로 무시한다. 공용 데이터 요청은 다른 화면이 사용할 수 있으므로 강제 abort하지 않는다.

## 출처와 사용 조건

- OverFast 공식 문서: https://overfast-api.tekrop.fr/ (기술 응답 및 하루 캐시). API 구현의 MIT 라이선스는 Blizzard 영상의 별도 권한을 뜻하지 않는다.
- Blizzard Video Policy: https://www.blizzard.com/en-us/legal/dd76b654-f2c4-4aaa-ba49-ca3122de2376/blizzard-video-policy (비상업적 커뮤니티 제작 조건). 웹 도구의 정책 전문 열기는 실패했으며 검색 결과의 공식 정책 개요를 확인했다.
- 각 영웅 공식 페이지는 아래 표에 연결했다. 기존 상세 화면과 같은 원본 CDN 참조를 **로컬에서** 검증했다. 새로운 재배포/자체 호스팅/모든 새 용도의 포괄적 허가를 확보했다고 주장하지 않는다. 공개 적용 전 해당 사용 조건의 최종 검토가 남아 있다.

## 검증과 전송 비용

- 전체 npm test: **547/547 통과**. 콜드 시작 시간 보정 후 관련 10/10 통과.
- 프로덕션 빌드 및 verify:pages 통과 (base=/HOW/, 26 assets). 기존 500KB 초과 번들 경고는 유지된다.
- 320/375/390/430/768/1024/1440/1920 × KO/EN/JA의 공유 결과/Reduced Motion/열기·닫기/가로 넘침 및 JS 오류 확인.
- 390/1440 일반 모션에서 키보드 Enter, 높이 중간값, 닫기, 5회 빠른 반복, 복수 details, 동적 본문 추가와 height auto 복구를 확인했다. full-page 캡처는 뷰포트/관측에 영향을 주어 중간 프레임 확인에 적합하지 않았으므로 고정 뷰포트 캡처와 rAF 좌표 기록으로 판정했다.
- 390/1440 실제 영웅 상세의 기술 영상 펼치기 확인. 기술/특전 긴 문장 모바일 펼치기 및 개요 탭의 제공 중인 이유/패치 UI도 별도 기록했다. 데이터가 없는 패치 모드를 가상으로 만들어 검증하지 않았다.
- 390/1440에서 16문항 실제 완료 → 공식 정크랫 MP4 스트리밍 → 최종 결과를 연속 프레임으로 확인했다. 음소거/인라인/최종 src 정리, 72.0% 동일 결과 유지, 공유 진입 미재생 확인.
- 모바일 시나리오에 재검사 → 건너뛰기, CDN 요청 실패 → 정상 결과 복구를 포함했다. 한 페이지에서 재검사를 반복해도 영웅 상세 요청은 총 1회였다 (후속 캐시 재사용 0회 추가).
- 런타임 네트워크 검증에서 OverFast 영웅 상세 응답은 저장한 실제 200 응답을 재생했고 **영상은 실제 공식 CDN**을 사용했다. 별도로 최신 정크랫 KO API도 1회 직접 조회하여 매핑을 대조했다. 전체 54명은 기존 저장 응답 조사이며 최신 실조회 54회가 아니다.
- 원본 Content-Length: 아나 7,792,493B / 겐지 15,858,833B / 정크랫 13,531,211B. 이는 전체 파일 크기이며 실제 수신량과 구분한다.
- CDP Network.dataReceived encodedDataLength 합: 390px 14,070,340B. 정상 재생·재검사 건너뛰기·실패 시나리오 합계. Range/캐시/취소에 따라 달라지며 매번 전체 파일이 절약된다고 주장하지 않는다.
- CDP Network.dataReceived encodedDataLength 합: 1440px 13,523,225B. 정상 재생 1회. Range/캐시/취소에 따라 달라지며 매번 전체 파일이 절약된다고 주장하지 않는다.
- 390px 펼치기 높이: 44.0–237.5px, 62개 서로 다른 높이 기록.
- 1440px 펼치기 높이: 44.0–237.5px, 48개 서로 다른 높이 기록.

물리 모바일 기기/OS 별 자동 재생은 미검증이다. 실패·늦은 응답·정확한 MP4 식별 등은 단위 테스트와 브라우저 주입 시나리오를 구분했다. 국가 통계 원격 제출 및 운영 수집은 실행하지 않았다.

## 54명 영상 조사 (저장된 공식 응답 기준)

| 영웅 | 기술 영상 MP4 참조 수 | 식별 기술 | 공개 상태 | 공식 출처 |
|---|---:|---|---|---|
| ana | 4 | ナノ・ブースト | 실제 재생/구간 검증 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/ana/) |
| anran | 7 | 검토 대기 | 식별 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/anran/) |
| ashe | 4 | B.O.B | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/ashe/) |
| baptiste | 5 | アンプリフィケーション・マトリックス | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/baptiste/) |
| bastion | 5 | 砲台モード | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/bastion/) |
| brigitte | 7 | ラリー | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/brigitte/) |
| cassidy | 3 | デッド・アイ | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/cassidy/) |
| dmon | 9 | 검토 대기 | 식별 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/dmon/) |
| doctrine | 5 | 검토 대기 | 식별 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/doctrine/) |
| domina | 5 | 검토 대기 | 식별 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/domina/) |
| doomfist | 5 | メテオ・ストライク | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/doomfist/) |
| dva | 8 | 自爆 | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/dva/) |
| echo | 6 | コピー | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/echo/) |
| emre | 4 | 검토 대기 | 식별 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/emre/) |
| freja | 4 | ボーラ・ショット | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/freja/) |
| genji | 5 | 龍撃剣 | 실제 재생/구간 검증 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/genji/) |
| hanzo | 6 | 龍撃波 | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/hanzo/) |
| hazard | 6 | ヘヴィ・レイン | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/hazard/) |
| illari | 4 | キャプティブ・サン | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/illari/) |
| jetpack-cat | 5 | 검토 대기 | 식별 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/jetpack-cat/) |
| junker-queen | 5 | ランペイジ | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/junker-queen/) |
| junkrat | 5 | RIPタイヤ | 실제 재생/구간 검증 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/junkrat/) |
| juno | 6 | オービタル・レイ | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/juno/) |
| kiriko | 5 | 狐走り | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/kiriko/) |
| lifeweaver | 6 | 命の樹 | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/lifeweaver/) |
| lucio | 6 | サウンド・バリア | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/lucio/) |
| mauga | 4 | ケージ・ファイト | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/mauga/) |
| mei | 4 | ブリザード | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/mei/) |
| mercy | 6 | ヴァルキリー | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/mercy/) |
| mizuki | 6 | 검토 대기 | 식별 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/mizuki/) |
| moira | 4 | コアレッセンス | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/moira/) |
| orisa | 5 | テラ・サージ | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/orisa/) |
| pharah | 6 | バレッジ | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/pharah/) |
| ramattra | 5 | アナイアレーション | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/ramattra/) |
| reaper | 5 | デス・ブロッサム | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/reaper/) |
| reinhardt | 5 | アース・シャター | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/reinhardt/) |
| roadhog | 5 | ホール・ホッグ | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/roadhog/) |
| shion | 5 | 검토 대기 | 식별 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/shion/) |
| sierra | 5 | 검토 대기 | 식별 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/sierra/) |
| sigma | 5 | グラビティ・フラックス | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/sigma/) |
| sojourn | 4 | オーバークロック | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/sojourn/) |
| soldier-76 | 5 | タクティカル・バイザー | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/soldier-76/) |
| sombra | 5 | EMP | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/sombra/) |
| symmetra | 4 | フォトン・バリア | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/symmetra/) |
| torbjorn | 5 | モルテン・コア | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/torbjorn/) |
| tracer | 4 | パルス・ボム | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/tracer/) |
| vendetta | 6 | サンダリング・ブレード | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/vendetta/) |
| venture | 4 | テクトニック・ショック | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/venture/) |
| widowmaker | 4 | インフラサイト | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/widowmaker/) |
| winston | 4 | プライマル・レイジ | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/winston/) |
| wrecking-ball | 6 | マインフィールド | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/wrecking-ball/) |
| wuyang | 5 | 검토 대기 | 식별 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/wuyang/) |
| zarya | 5 | グラビトン・サージ | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/zarya/) |
| zenyatta | 5 | 心頭滅却 | 구간 미검증 → 이미지 | [공식](https://overwatch.blizzard.com/ja-jp/heroes/zenyatta/) |

## 변경 파일

- src/views/expandableMotion.js, src/styles/expandableMotion.css, src/main.js: 공통 모션/수명주기.
- src/views/patchDisclosure.js, compactText.js, metaDashboardView.js: 기존 버튼 상태와 공통 높이 연결.
- src/views/playerSearchView.js, src/controllers/playerSearchController.js: 기존 결과 행 재사용/신규 행만 등장/중복 more 방지.
- src/data/heroUltimateReveals.js, src/services/heroUltimateRevealService.js: 명시적 식별/검증 구간/공유 캐시 재사용.
- src/views/heroMatchReveal.js, src/styles/heroMatch.css: 공개 연출·건너뛰기·fallback·자원 정리.
- src/controllers/heroMatchController.js, routingController.js, src/i18n/heroMatch.js: 신규 완료만 실행/언어별 문구.
- tests/expandReveal.test.js, expandAsyncResults.test.js, heroMatchNavigation.test.js: 새 흐름 및 회귀.

## 증거

.artifacts/expand-reveal/after: responsive.json, hero-disclosures.json, 390/1440-expansion-frames.json, expand-initial/middle/final PNG, reveal-0~6 PNG, reveal-flow.json. 원본 영상의 구간 검증 프레임은 .artifacts/expand-reveal/ana/genji/junkrat-*.png (영상 파일 저장 없음). 직전 결과 화면은 .artifacts/hero-match-final/after에 유지했다.

기존 미커밋 변경, Meta v2.2/데이터 v3/how-graph-archive/HOT/통계·패치 수집 정책을 보존했다. Commit·Push·배포·원격 데이터 변경 없음.

추가 실제 패치 카드 검증: 저장된 실제 JA 겐지 응답과 공식 패치 아카이브를 사용했다. 390px에서 버튼 펼치기/접기, 최종 hidden/aria 상태, 32개 서로 다른 본문 높이를 확인했다. 1440px에서 버튼 펼치기/접기, 최종 hidden/aria 상태, 32개 서로 다른 본문 높이를 확인했다. 증거는 after/patch-motion.json 및 390/1440-patch-open.png이다. 이 검증은 별도의 가상 패치 데이터를 생성하지 않았다.

최종 git diff --check exit 0. 실제 모바일 기기와 브라우저가 노출하지 않는 OS 데이터 절약 설정은 미검증이며, connection API가 없으면 해당 OS 설정을 직접 감지할 수 없다.

