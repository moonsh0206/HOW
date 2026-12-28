# HOW Counter DB v0.2 로컬 적용 기록

## 원본과 변환

- 원본: 사용자가 지정한 `C:\Users\Sunghoon\Downloads\HOW_Counter_DB_v0.2.xlsx` (읽기 전용)
- SHA-256: `1f179bb1dd2ceda14cd937d412da66f2aca1fe400712774d993124e22a66dfdc`
- 원본 작성 기준일: 2026-12-15. 모든 55개 행의 원본 상태는 `미검수`.
- 재생성: `python scripts/convert-counter-db.py "C:\Users\Sunghoon\Downloads\HOW_Counter_DB_v0.2.xlsx"`
- 출력: `src/data/counterDbV02.json`. 원본 순서와 방향, 원본 메모 3개를 보존한다.

| 역할 | 영웅 | 우선 | 조건부 |
|---|---:|---:|---:|
| 돌격 | 15 | 48 | 29 |
| 공격 | 24 | 67 | 50 |
| 지원 | 16 | 44 | 28 |
| 합계 | 55 | 159 | 107 |

기존 HOW 수동 검토 DB는 54명 기준 82개 관계다. 새 원본과 관계 ID가 겹치는 것은 59개, 새 원본에서 빠진 것은 23개, 새로 들어온 것은 207개다. 기존 DB 파일은 비교 근거로 보존하고, 서비스 기본값만 v0.2로 교체했다. 역방향 관계를 추가로 생성하지 않는다. `퀸`, `애코`, `위도우`, `트레`, `디바`, `디몬`은 고유 영웅 ID에만 연결한다. 솜브라는 공식 지원 역할이다.

## 근거 상태와 검토 제안

엑셀은 관계와 순서를 제공하지만 영웅별 기술 근거 열이 대부분 비어 있다. 현재 266개 중 기존 HOW의 기술 중심 설명을 재사용할 수 있는 동일 방향 관계는 47개다. 나머지 219개에는 이유, 승률, 점수 또는 확정 검증 상태를 생성하지 않았다. 상세 화면에는 후보 관계를 보여주되, 기존 근거가 있는 항목에서만 `이유`를 펼칠 수 있다. 공식 영웅 기술 링크는 별도 확인 출처이며 관계 자체의 검증 증거로 취급하지 않는다. 전체 266개에 대한 최신 기술 검증은 별도의 편집 검토가 필요하다.

우선 재검토할 관계:

- 자리야 대상 윈스턴: 원본은 우선 관계를 유지한다. 기존 HOW 검토에서는 전선 우회 전략과 직접 교전 지표가 상충했다. [윈스턴 기술](https://overwatch.blizzard.com/en-us/heroes/winston/), [자리야 기술](https://overwatch.blizzard.com/en-us/heroes/zarya/)을 바탕으로 교전 조건을 분리해 판단해야 한다.
- 벤처 대상 캐서디: 원본은 우선 관계를 유지한다. [캐서디의 이동 방해 기술](https://overwatch.blizzard.com/en-us/heroes/cassidy/)과 [벤처의 잠복·돌진](https://overwatch.blizzard.com/en-us/heroes/venture/) 사이의 적용 시점에 따라 결과가 달라질 수 있다.
- 윈스턴 대상 솜브라: 원본의 조건부 관계와 `사이버 스페이스 사용 시`라는 사용자 메모를 보존했다. [현재 솜브라 기술](https://overwatch.blizzard.com/en-us/heroes/sombra/)은 지원 역할 및 사이버 스페이스를 명시한다.
- 허드슨 관계: [공식 허드슨 기술](https://overwatch.blizzard.com/en-us/heroes/hudson/)에 우산 방어, 이동, 시야 제한 등이 있다. 개별 상성의 우위는 아직 검증되지 않았다.

Counterwatch의 데이터셋·점수·승률은 새 DB로 복제하지 않았다. 외부 카운터 API 호출이나 예약 수집도 추가하지 않았다.
