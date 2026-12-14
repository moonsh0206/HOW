# 최신 Push 이후 모바일 궁극기 영상 재생 회귀 조사

2026-12-08 KST. 대상 main `d949ab5`; 비교 `00973f2`, 영상 구현 최초 관련 `1f3c888`.

## 결론: 원인 미확정, 운영 코드 변경 없음

사용자가 보고한 실제 휴대폰 인증서 경고는 현재 PC/Chrome 모바일 에뮬레이션에서 재현되지 않았다. 외부 영상 서버 장애라고 결론 내리지 않는다. 반대로 최근 Push가 원인이라는 가설도 현재 확보한 실패 요청/기기 자료로는 입증하지 못했다. **원인 확인 전 URL/포맷/보안 속성을 추측으로 바꾸지 않았다.** 인증서 검증 무시, HTTP downgrade, 프록시 우회, 전체 롤백을 하지 않았다.

휴대폰의 OS/버전, 브라우저/인앱 여부, 영웅, 실제 페이지 URL, 경고에 표시된 실패 도메인·오류 코드가 아직 제공되지 않았다. 같은 물리 기기에서 구·신 버전을 비교하지 못했으며, 이 정보가 다음 원인 분리에 필요하다. 이전 정상 커밋이 00973f2가 아니라면 해당 SHA도 확인해야 한다.

## 커밋 및 요청 경로 조사

| 항목 | 00973f2 → d949ab5 |
|---|---|
| `heroUltimateReveals.js` 54명 URL 카탈로그 | 바이트 동일 |
| `heroUltimateRevealService.js` | 바이트 동일 |
| heroDetailService/normalizer | 이 변경에서 수정 없음 |
| MP4/WebM | 계속 MP4 전용, WebM 자동 fallback 없음 |
| video src / source | 계속 video.src=검증된 MP4, source 요소 0개 |
| preload / autoplay | preload=auto; loadedmetadata에서 muted play(); autoplay 속성 추가 없음 |
| muted / playsinline | 둘 다 true, 관련 속성 유지 |
| crossOrigin | 설정 없음(null), 변경 없음 |
| 모바일 wide 분기 | 동일 MP4의 보조 backdrop, 기존 분기 그대로 |
| 포스터 | 기존 ability.video.thumbnail, URL 변경 없음 |
| 전체 화면/스크롤 잠금 | 유지 |
| 실제 변경 | full-black 이후 결과 DOM 준비, image decode 제한 대기, 결과 모션 시작 및 암전 해제 순서 |

마지막 변경에서 image.decode는 **영상 종료/실패 후** 이미 생성한 결과 이미지의 준비를 기다린다. 이전에도 같은 heroArt 이미지 src를 생성했다. 새 영상 서버·새 MP4·새 포스터 도메인을 추가하지 않았다. 위 비교는 알려진 변경 범위에 대한 증거이며, 휴대폰에서 어떤 요청이 실패했는지를 대신하지 않는다.

`1f3c888`에서 영상 서비스·카탈로그·Reveal 모듈이 도입됐다. `a8cb167`에는 이 모듈이 없어 현재 의미의 직접 정상 비교 대상으로 사용하지 않았다. `1f3c888` 이후 매체 서비스와 카탈로그는 동일하다.

## 공개 배포와 로컬 대조

공개 `/HOW/ko/find-your-hero/` 및 JS는 HTTP 200. 공개 JS `index-DyME7MJo.js`는 로컬 dist의 동명 파일과 **바이트 동일**, SHA-256을 deployment.json에 보존했다. 공개 HTML/JS에 최신 result-preparing 코드가 존재한다. BASE_URL `/HOW/`는 같은 외부 절대 HTTPS MP4/포스터 URL을 사용하므로 영상 경로에 추가되지 않는다.

공개 HTML Cache-Control은 max-age=600. 현재 소스/배포 번들에는 서비스 워커 등록 코드가 없다. 새로운 브라우저 컨텍스트로 구·신 비교해 기존 캐시 영향을 배제했다. 사용자의 기존 휴대폰 캐시/등록 상태는 직접 확인하지 못했으므로 별도 미검증이다. 저장 데이터 삭제나 강제 서비스 워커 해제를 추가하지 않았다.

## 실제 네트워크·TLS 및 재생 비교

실제 HTTPS 원본을 요청했다. Node HTTPS의 `rejectUnauthorized:true` 및 Chrome의 `ignoreHTTPSErrors:false`로 인증서 검증을 유지했다. 엠레·아나·트레이서의 MP4는 HTTP 206/video/mp4, 포스터는 200 또는 206으로 응답했다. 승인된 TLS 연결이었고 Chrome에서는 TLS 1.3 및 DigiCert 계열 인증서 정보를 기록했다. 브라우저에 따라 연결된 CDN edge/체인이 다를 수 있으므로 **이 결과로 휴대폰의 인증서 오류가 없다고 주장하지 않는다.**

실시간 OverFast 영웅 상세도 3건만 조회했다(통계 수집 아님). raw video.link.mp4가 기존 카탈로그와 같고 포스터도 저장된 검증 자료와 일치했다. 현재 normalizer는 이 raw.link 구조를 video.mp4로 변환하므로 스키마 오해로 인한 오류는 발견되지 않았다. 429/재시도나 대규모 요청은 하지 않았다.

동일한 Chrome, 390×844 모바일 터치 에뮬레이션, 새 컨텍스트, 같은 영웅/동일 URL, 구·신 Reveal 원본 모듈로 6회 비교했다. 실제 영상·포스터 요청은 모의 응답으로 대체하지 않았다. metadata/playing/readyState/currentTime 및 실패 요청을 기록했다.

| 영웅 | 00973f2 | d949ab5 | SSL 실패 |
|---|---|---|---|
| 엠레 | metadata→playing, 시간 진행 | metadata→playing, 시간 진행 | 없음 |
| 아나 | metadata→playing, 시간 진행 | metadata→playing, 시간 진행 | 없음 |
| 트레이서 | metadata→playing, 시간 진행 | metadata→playing, 시간 진행 | 없음 |

모두 0초부터 재생, readyState=4, muted/playsInline=true, preload=auto, crossOrigin=null. 페이지 오류도 0. 이는 PC Chrome 모바일 에뮬레이션의 실제 원본 재생 확인이지 Samsung Internet/iPhone Safari/카카오 인앱의 실기기 검증이 아니다. 첫 재생 및 시간 진행을 비교했으며 모든 영상을 자연 종료까지 검사하지 않았다.

## 보존된 자료

`.artifacts/video-regression/`:
- commit-comparison.json 및 구·신 Reveal 모듈: 읽기 전용 git show 결과.
- deployment.json, public.js, public-headers.json: 공개 버전·해시·헤더.
- live-abilities.json: 실제 API URL 대조.
- tls.json: HTTPS 응답과 인증서 승인/유효기간/SAN 정보(재사용 TLS 세션은 일부 인증서 세부 필드 생략).
- browser-comparison.json: 실제 요청 URL·HTTP/MIME·TLS·playing 이벤트·재생 속성.
- `{hero}-{commit}.png`: 6개 실제 재생 화면.
- harness.html/browser.cjs: 동일 환경 비교용 로컬 도구. 운영 앱에 포함되지 않는다.

## 미검증 및 다음 확인

실패한 휴대폰에서 실제 실패 요청의 호스트 및 NET::ERR_CERT_* 등 오류를 확보해야 한다. 영상 본문 도메인, 포스터 도메인, API 도메인, 페이지 자체 중 어디가 실패하는지 구분한다. 같은 기기/네트워크에서 정상 커밋과 최신 모듈을 비교해 차이가 입증되면 그 부분만 수정한다. 현재는 어느 도메인도 실패했다고 확인되지 않았으므로 특정 서버를 탓하거나 임의의 대체 URL을 제공하지 않는다.

실제 코드 수정: 없음. 신규 파일: 이 조사 보고서만 추가. 이전 디자인/분석/공유/영상·결과 모션 유지. Commit/Push/배포/워크플로·원격 설정 변경 없음.

## 최종 검증 결과

- npm test: **592/592 통과**, 실패/건너뛰기 0.
- npm run build: 성공, 666개 정적 다국어 진입 페이지. 기존 chunk-size 안내만 존재.
- npm run verify:pages: 성공, 40개 로컬 참조 검증.
- git diff --check: 통과.
- 재빌드 후에도 공개 JS와 로컬 번들 바이트 일치 유지.
- 앱 소스/설정/영상/통계 변경 없음. 추적되는 변경 파일은 이 문서 하나이며, 비교 도구와 캡처는 .artifacts에만 있다.

**재현 및 원인 확인이 남아 있으므로 '수정 완료'로 판정하지 않는다.** 실패 기기/브라우저/영웅/경고 도메인·오류 코드와 정상 배포 SHA가 확보되면 실제 실패 요청을 기준으로 최소 수정할 수 있다.
