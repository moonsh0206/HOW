# HOW Hero Match v1.0 — 독립 통계 API 운영 연결

현재 원격 계정·D1·Worker·Turnstile은 생성/배포하지 않았다. 아래 원격 명령은 사용자 승인 이후 운영자가 실행하는 절차다. 기존 GitHub Actions, v3 수집기, how-graph-archive와 연결하지 않는다.

## 로컬 사용

Node.js 22.13 이상(권장 24)의 `node:sqlite`를 사용한다. 새 npm 패키지 설치 없이 실제 SQLite로 Worker와 동일한 요청 처리 코드를 실행한다.

```powershell
npm run hero-match:api
```

API: `http://127.0.0.1:8787`. DB: `.artifacts/hero-match/local.sqlite` (Git 제외). localhost에만 바인딩된다. 별도 PowerShell에서:

```powershell
$env:VITE_HERO_MATCH_API='http://127.0.0.1:8787'
npm run dev
```

허용 로컬 Origin은 `127.0.0.1:5173`, `localhost:5173`, 브라우저 QA `127.0.0.1:5282`다. 로컬 보안 우회는 `ENVIRONMENT=local` **및 요청 URL이 localhost**인 경우에만 가능하다. 원격 Worker에는 적용되지 않는다. 로컬 SQLite에서 발생하는 실험용 참여 건수는 운영 자료가 아니며 원격으로 복사하지 않는다.

기본 프런트엔드에서 `VITE_HERO_MATCH_API`가 비어 있으면 통계는 수집 준비 상태, 제출은 비활성이다. 검사·결과·공유는 정상 동작하며 외부 통계 서버로 요청하지 않는다. 프런트에 비밀키는 필요하지 않다.

## API 계약

- `POST /v1/results`: 명시적 동의 후 결과 제출. `result_id` UUID v4, `quiz_version`, `hero_key`, `type_key`, `country_code`, `country_mode` (`manual`/`infer`), `consent:true`, 16개 `answers`, 일회용 `turnstile_token`을 받는다.
- 서버는 동일한 순수 추천 알고리즘으로 결과를 재계산한다. 클라이언트가 보낸 영웅·유형이 다르면 거절한다. 응답은 검증 중 메모리에서만 사용하며 저장하거나 로깅하지 않는다.
- `GET /v1/stats?country=all&version=1.0.0`: 전체 완료 건수, 영웅 TOP 5, 유형별 분포, 공개 가능한 국가별 참여 건수를 한 번에 반환한다.
- `GET /v1/stats?country=KR&version=1.0.0`: 같은 데이터를 해당 국가로 한정한다. `ZZ`는 국가 미확인이다. 영웅/유형 통계 전환에는 재요청이 필요 없다.
- 성공 제출 `201 accepted`, 동일 ID/동일 결과 재시도 `200 duplicate`, ID 상충/토큰 재사용 `409`, 입력 오류 `400`, Origin/봇 검증 실패 `403`, 제한 `429` (`Retry-After:60`), 보호 장치나 DB 장애 `503`.
- 세계/국가 집합 20건 미만은 `insufficient`; `total:0`은 공개 억제용이며 UI에서 0건으로 표시하지 않는다. 영웅/유형 셀은 5건 이상만 공개한다. 국가 참여 목록도 국가별 20건 이상만 제공한다. 분모는 해당 집합의 실제 전체 건수이며 숨긴 범주를 빼서 재정규화하지 않는다.
- 기준 시각은 UTC 조회 시각 `asOf`. 화면에서는 현재 언어와 브라우저 시간대로 표시한다.

## DB와 개인정보

`migrations/0001_results.sql`의 `results`에는 아래 여섯 열만 저장한다.

| 열 | 의미 |
|---|---|
| result_id | 검사 시도 UUID; 재전송 멱등성 |
| country_code | 직접 선택, 동의 후 CF 국가 추정, 또는 ZZ |
| hero_key | 검증한 1위 영웅 |
| type_key | 검증한 11개 유형 중 하나 |
| quiz_version | 1.0.0; 다른 버전 통계를 섞지 않음 |
| created_at | 서버 완료 시각(UTC) |

이름·이메일·BattleTag·원본 IP·응답 배열은 DB 열이 없다. 답변은 브라우저 탭의 sessionStorage에만 보관한다. 공유 URL에는 응답 코드가 **fragment**로 들어가며 Pages 서버/통계 API 요청 경로로 전송되지 않는다. 링크를 받은 사람은 같은 결과와 답변 조합을 복원할 수 있으므로 공유 영역에 이를 알린다. 공유 결과는 통계에 자동 제출하지 않는다.

별도 `consumed_tokens` 테이블에는 봇 검증 토큰의 SHA-256과 10분 만료 시각만 저장한다. 제출 트랜잭션과 유니크 제약으로 동시 토큰 재사용도 막는다. 매 제출 및 독립 Worker의 시간당 정리 스케줄이 만료 해시를 삭제한다. 최대 한 시간가량 잔존할 수 있으며 원본 토큰·IP는 저장하지 않는다. 검사 원본 6개 필드는 누적 참여 집계와 중복 방지를 위해 유지한다. 개인 식별자와 문항별 장기 기록을 추가하지 않는다.

원본 IP는 Worker 메모리에서 당일 salt와 해시하여 Rate Limit binding 키로만 사용한다(분 단위 제한). D1에 기록하지 않는다. Cloudflare 플랫폼 차원의 보안/접속 로그 정책은 운영 계정에서 별도로 확인해야 한다. 앱은 요청 본문을 로그하지 않으며 Wrangler observability는 꺼 두었다.

30요청/60초 Rate Limit은 CF 위치별 방어이며 전 세계 단일 원자 카운터가 아니다. 검사는 고유 사용자 수가 아닌 **유효 완료 건수**다. 새로 검사한 정당한 참여까지 중복 사용자로 추정하지 않는다. Turnstile·요청 제한은 모든 자동화를 완벽히 식별한다고 주장하지 않는다.

## 승인 후 원격 연결 순서

1. Cloudflare 계정에서 HOW 전용 D1과 Worker, Turnstile 사이트를 생성한다. 기존 데이터 저장소와 공유하지 않는다.
2. Wrangler CLI 버전을 고정하여 팀 환경에 설치하고 로그인한다. 여기서는 CLI 설치/로그인/원격 실행을 하지 않았다.
3. 승인 후 DB를 생성한다. 예: `wrangler d1 create how-hero-match`. 반환된 UUID를 `workers/hero-match/wrangler.toml`의 `database_id`에 넣는다.
4. 승인 후 마이그레이션: `wrangler d1 migrations apply how-hero-match --remote --config workers/hero-match/wrangler.toml`.
5. Turnstile의 허용 hostname을 실제 HOW 도메인으로 제한한다. 서버 `ALLOWED_ORIGINS`는 정확한 HTTPS Origin만 포함한다(`https://moonsh0206.github.io`; `/HOW/`는 Origin에 넣지 않는다). 쿠키나 `Access-Control-Allow-Origin:*`를 사용하지 않는다.
6. 서버 전용 비밀을 설정한다: `wrangler secret put TURNSTILE_SECRET --config workers/hero-match/wrangler.toml`, 동일하게 `RATE_LIMIT_SALT`(32자 이상 무작위). `.dev.vars`는 Git에서 제외한다. D1 바인딩과 Rate Limiter가 없으면 운영은 실패 닫힘 상태다.
7. 승인 후 `wrangler deploy --config workers/hero-match/wrangler.toml`. 이 스케줄은 토큰 해시 정리 전용이며 기존 매일 10시 통계 수집과 무관하다.
8. Pages 빌드 환경의 **공개** 설정만 지정한다: `VITE_HERO_MATCH_API=https://<approved-worker-domain>` 및 `VITE_HERO_MATCH_TURNSTILE_SITE_KEY=<public-site-key>`. `TURNSTILE_SECRET`/DB 인증/관리자 키는 VITE 변수에 절대 넣지 않는다.
9. 실제 Origin의 CORS, Siteverify action `hero-match`·hostname, 중복 제출, 429, 최소 표본, 장애 분리를 스테이징에서 확인한 뒤 별도 Pages 배포 승인을 받는다.

## 검증 범위와 남은 작업

실제 로컬 SQLite 마이그레이션·API·집계를 테스트했다. Worker 비즈니스 코드와 D1 prepared statement/batch 계약은 로컬 어댑터로 검증했다. Cloudflare workerd/D1 원격 실행, 실제 Turnstile challenge, 실제 계정 권한·지역별 rate limiting은 아직 검증하지 않았다. 원격 배포 성공으로 보고하지 않는다.

공식 문서:
- [D1 Database / batch 트랜잭션](https://developers.cloudflare.com/d1/worker-api/d1-database/)
- [Turnstile 서버 검증](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
- [Workers Rate Limiting binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- [로컬 지원 binding](https://developers.cloudflare.com/workers/local-development/bindings-per-env/)
