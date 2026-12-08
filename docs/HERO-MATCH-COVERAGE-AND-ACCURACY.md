# Hero Match 개인 성향 분석·후보 커버리지·정확도 검증

2026-12-08 KST. 최신 로컬 Hero Match v1.1.0, lambda=0.15 기준. 추천 공식/문항 점수/영웅 프로필/공유 버전/서버 검증은 변경하지 않았다.

## 실제 구현

heroMatchPersonalityModel.js가 사용자 답변만 받아 userTraits()로 벡터를 다시 계산한다. 행동 5축과 opening/lead 두 일상 주도성 문항을 사용한다. 영웅 프로필을 개인 성격으로 복사하지 않으며 게임 공격성/거리/기동성 등에서 현실 성격을 추론하지 않는다. 낮음(≤35)/중립/높음(≥65)을 중립적인 선호로 표현한다. 서로 상반된 일상 주도성 응답은 유연한 방향으로 설명한다.

개인 제목, 5개 완결 문장, 중복 없는 태그 4개, 근거 값이 결정론적으로 생성된다. KO/EN/JA, 추가 네트워크 없음. 영웅 기본 유형은 왼쪽, YOUR PERSONALITY는 오른쪽, 세 가지 특징은 두 영역 아래이다. 모바일 읽기 순서도 영웅→사용자 성격→세 가지 특징이다. 기존 심리검사 아님 안내를 유지한다. 최초 결과 모션에만 연동하고 공유/통계 버튼은 재등장시키지 않는다.

동일 영웅의 서로 다른 합성 응답 예: mizuki: 2023301121221213 / 3120213332110302; illari: 0301221222310311 / 0223310020132201; soldier-76: 2333121111200012 / 3202323311030012. 원문 해석/근거는 JSON personalPairs에 있다. 실제 사람의 성격·선호도 데이터가 아니다.

## 실험 설계와 재현

명령: node scripts/analyze-hero-match-coverage.js
데이터: docs/qa/hero-match/coverage-accuracy.json

- 균등 독립 선택 100,000개, 고정 seed 20261208. 16문항 모두 실제 0~3 선택지만 사용한다.
- 문항 1/16의 16개 층에 250개씩 별도 표본 4,000개. 주 분포 10만에 섞지 않았다.
- 플레이/행동 4×4 극단·중간 앵커 16개와 영웅별 좌표 하강 탐색을 별도로 수행했다.
- 1,000개 기준 응답 × 16문항 × 다른 3개 선택 = 48,000개 민감도 사례.
- 독립 계산식은 100개 응답의 54명 전체 순위/미반올림 점수를 production matchHeroes와 대조했다. 각 영웅 1위 증거 54개와 프로필 역순도 production 함수로 재검증했다.
- 이번 실행 시간 약 6.48초. 4^16 전체 탐색이나 수학적 전역 최대 점수 증명은 아니다.

프로필 54개, ID 중복 0, 돌격 15/공격 23/지원 16. 모든 후보가 동일 거리 계산에 참여한다. 이미지·영상·티어·즐겨찾기 필드를 제거해도 결과가 같음을 테스트했다. 명백한 후보 누락/하드코딩/역방향 점수 구현 오류는 발견하지 못했다.

## 추천 도달 가능성 및 빈도

**54/54 모두 1위 증거가 존재한다.** 무작위 표본에서도 모두 한 번 이상 1위였다. 아래 비율은 실제 사용자 인구 분포가 아니다. 최대 적합도는 표본/목표 탐색에서 관측한 값이며 전역 최댓값을 보증하지 않는다. 1위가 아닌 상황에서의 해당 영웅 점수도 포함한다.

| 영웅 | 역할 | 1위 횟수 | TOP3 횟수 | 표본 비율 | 관측 최대 적합도 | 최고 순위 | 1위 유효 응답 | 가까운 경쟁 프로필 |
|---|---|---:|---:|---:|---:|---:|---|---|
| 아나 (ana) | 지원 | 144 | 449 | 0.144% | 92.2% | 1 | 3202300023210201 | zenyatta |
| 안란 (anran) | 공격 | 209 | 828 | 0.209% | 92.2% | 1 | 2122131321211323 | vendetta |
| 애쉬 (ashe) | 공격 | 990 | 6930 | 0.990% | 90.8% | 1 | 2203022331021311 | cassidy |
| 바티스트 (baptiste) | 지원 | 340 | 2495 | 0.340% | 94.3% | 1 | 1131212033333201 | wuyang |
| 바스티온 (bastion) | 공격 | 4274 | 11770 | 4.274% | 91.5% | 1 | 1202322220032020 | torbjorn |
| 브리기테 (brigitte) | 지원 | 2688 | 8038 | 2.688% | 91.4% | 1 | 3132100023301010 | zarya |
| 캐서디 (cassidy) | 공격 | 3728 | 12819 | 3.728% | 94.2% | 1 | 2013302230200033 | ashe |
| D.Mon (dmon) | 돌격 | 2197 | 7613 | 2.197% | 92.5% | 1 | 3022310123331133 | dva |
| 독트린 (doctrine) | 지원 | 2653 | 10145 | 2.653% | 91.1% | 1 | 2120210133211313 | mizuki |
| 도미나 (domina) | 돌격 | 1307 | 5269 | 1.307% | 92.3% | 1 | 3313102103332112 | sigma |
| 둠피스트 (doomfist) | 돌격 | 7 | 36 | 0.007% | 92.7% | 1 | 3023033231133332 | genji |
| D.Va (dva) | 돌격 | 465 | 2192 | 0.465% | 93.1% | 1 | 1032333330331011 | lucio |
| 에코 (echo) | 공격 | 213 | 1071 | 0.213% | 92.4% | 1 | 2131110331231233 | pharah |
| 엠레 (emre) | 공격 | 1991 | 9059 | 1.991% | 91.7% | 1 | 1123231130000231 | pharah |
| 프레야 (freja) | 공격 | 24 | 268 | 0.024% | 92.1% | 1 | 2313130331031332 | sojourn |
| 겐지 (genji) | 공격 | 18 | 107 | 0.018% | 92.5% | 1 | 0123132332302233 | shion |
| 한조 (hanzo) | 공격 | 457 | 1851 | 0.457% | 93.3% | 1 | 0333101221022313 | sierra |
| 해저드 (hazard) | 돌격 | 285 | 1614 | 0.285% | 91.0% | 1 | 2022333321013331 | doomfist |
| 일리아리 (illari) | 지원 | 2272 | 5927 | 2.272% | 90.9% | 1 | 0301221222310311 | domina |
| 제트팩 캣 (jetpack-cat) | 지원 | 735 | 2815 | 0.735% | 92.4% | 1 | 3031102313231122 | juno |
| 정커퀸 (junker-queen) | 돌격 | 423 | 1748 | 0.423% | 93.3% | 1 | 2123332002102333 | hazard |
| 정크랫 (junkrat) | 공격 | 2603 | 7997 | 2.603% | 90.3% | 1 | 2131003311022232 | pharah |
| 주노 (juno) | 지원 | 2151 | 5583 | 2.151% | 95.3% | 1 | 2320301201230232 | wuyang |
| 키리코 (kiriko) | 지원 | 308 | 1069 | 0.308% | 90.8% | 1 | 1233321233313131 | wuyang |
| 라이프위버 (lifeweaver) | 지원 | 510 | 1578 | 0.510% | 91.7% | 1 | 1320202001332210 | baptiste |
| 루시우 (lucio) | 지원 | 335 | 1153 | 0.335% | 90.5% | 1 | 1023311310312222 | dva |
| 마우가 (mauga) | 돌격 | 4003 | 11992 | 4.003% | 92.9% | 1 | 3123330023002213 | junker-queen |
| 메이 (mei) | 공격 | 4528 | 12235 | 4.528% | 91.9% | 1 | 1132000121113010 | symmetra |
| 메르시 (mercy) | 지원 | 806 | 2725 | 0.806% | 94.2% | 1 | 0033201213230012 | jetpack-cat |
| 미즈키 (mizuki) | 지원 | 1107 | 6222 | 1.107% | 90.3% | 1 | 2023301121221213 | doctrine |
| 모이라 (moira) | 지원 | 12578 | 22478 | 12.578% | 94.5% | 1 | 0010302120100130 | brigitte |
| 오리사 (orisa) | 돌격 | 8157 | 30267 | 8.157% | 92.0% | 1 | 2200112133230301 | ramattra |
| 파라 (pharah) | 공격 | 623 | 2790 | 0.623% | 91.4% | 1 | 1232012210102232 | echo |
| 라마트라 (ramattra) | 돌격 | 1814 | 8950 | 1.814% | 91.8% | 1 | 2100333033002301 | orisa |
| 리퍼 (reaper) | 공격 | 1122 | 3952 | 1.122% | 94.5% | 1 | 2030230221120333 | venture |
| 라인하르트 (reinhardt) | 돌격 | 725 | 2619 | 0.725% | 95.1% | 1 | 2020231002233131 | brigitte |
| 로드호그 (roadhog) | 돌격 | 3718 | 7863 | 3.718% | 90.3% | 1 | 1012130001300320 | mauga |
| 시온 (shion) | 공격 | 58 | 316 | 0.058% | 93.2% | 1 | 0023122230132332 | genji |
| 시에라 (sierra) | 공격 | 411 | 3137 | 0.411% | 94.0% | 1 | 0230032131313312 | ashe |
| 시그마 (sigma) | 돌격 | 215 | 1458 | 0.215% | 90.5% | 1 | 2102303023331321 | domina |
| 소전 (sojourn) | 공격 | 405 | 2053 | 0.405% | 91.1% | 1 | 2322001331132333 | freja |
| 솔저: 76 (soldier-76) | 공격 | 18920 | 36461 | 18.920% | 93.9% | 1 | 2333121111200012 | ashe |
| 솜브라 (sombra) | 지원 | 1231 | 3743 | 1.231% | 92.6% | 1 | 1023202202332320 | mizuki |
| 시메트라 (symmetra) | 공격 | 2851 | 8967 | 2.851% | 91.6% | 1 | 3110012031222300 | mei |
| 토르비욘 (torbjorn) | 공격 | 2885 | 11025 | 2.885% | 92.1% | 1 | 0131030013230102 | bastion |
| 트레이서 (tracer) | 공격 | 2 | 21 | 0.002% | 92.2% | 1 | 2033011220203123 | genji |
| 벤데타 (vendetta) | 공격 | 96 | 528 | 0.096% | 93.1% | 1 | 3013330100100313 | anran |
| 벤처 (venture) | 공격 | 489 | 2115 | 0.489% | 93.8% | 1 | 3010013311003012 | anran |
| 위도우메이커 (widowmaker) | 공격 | 190 | 551 | 0.190% | 91.7% | 1 | 2211001221033312 | hanzo |
| 윈스턴 (winston) | 돌격 | 302 | 1163 | 0.302% | 93.2% | 1 | 3230223200212311 | dva |
| 레킹볼 (wrecking-ball) | 돌격 | 41 | 100 | 0.041% | 90.8% | 1 | 3121123331013233 | tracer |
| 우양 (wuyang) | 지원 | 466 | 2273 | 0.466% | 95.1% | 1 | 1102300330321302 | baptiste |
| 자리야 (zarya) | 돌격 | 827 | 2888 | 0.827% | 94.7% | 1 | 1011133222212302 | ramattra |
| 젠야타 (zenyatta) | 지원 | 103 | 684 | 0.103% | 91.2% | 1 | 0302202011113212 | ana |

## 솔저: 76 18.92% / 트레이서 2회의 원인

균등한 선택지 추출이 균등한 성향 벡터를 만들지 않는다. 두 문항 평균 축은 중간으로 몰린다. 실제 표본에서 기동성 표준편차는 26.44, 단일 문항인 거리 표준편차는 37.35였다. 대부분 축의 평균은 약 50이고 계획성은 54.30였다.

솔저 프로필은 기동성60/주도성60/조작70/협동50/계획55처럼 중앙과 비교적 가깝고 거리는75다. 트레이서는 기동성100/도전100/위험100/조작90/지원5/거리10 등 여러 극단 선호를 함께 요구한다. 두 문항 평균이 동시에 극단에 도달하는 조합이 드물고, 유사한 겐지·시온 등과도 경쟁한다. 축은 adapt 공통 문항으로 상관되므로 주변 확률을 단순 곱해 추정하지 않았다.

같은 10만 응답에서 maxGap을 제거한 base-only 대조는 솔저 18573회(18.573%), 트레이서 4회였다. 따라서 중앙 프로필 우세가 v1.1 보정만의 문제는 아니다. 트레이서 2→4회는 희귀 사례라 통계적 개선으로 단정할 수 없다. base-only와 v1.1의 1위가 달랐던 사례는 22066회였다. 이 대조는 운영에 적용하지 않았다.

거리 선택별 솔저 1위 횟수(각 선택 약 2.5만): 0번: 57/24922, 1번: 2366/24952, 2번: 6140/25019, 3번: 10357/25107. 트레이서 두 사례는 모두 가장 가까운 거리 선택에서 나왔다. 균등한 추천 확률을 목표로 영웅 점수·빈도를 조작하지 않았다.

## 거리 65.3% 민감도

space 문항은 거리 축 전체를 0/33/67/100으로 결정한다. baseDistance에서 플레이 60%의 6축이므로 한 축은 제곱거리의 10%를 차지하고, lambda 0.15의 maxGap 항에도 영향을 줄 수 있다. 두 문항 평균 축의 한 답변 변경보다 변화 폭이 크다. 48,000개 민감도 실험은 인접 선택만이 아니라 0→3 같은 큰 변화도 포함한다.

| 문항 | 실제 측정 가중치 | 1위 변경률 | 평균 11축 RMS 변화(점) |
|---|---|---:|---:|
| opening | initiative:1 | 25.3% | 8.33 |
| space | range:1 | 65.3% | 16.81 |
| movement | mobility:1 | 39.5% | 8.45 |
| focus | precision:1 | 35.3% | 8.33 |
| help | support:1 | 42.7% | 8.42 |
| tempo | aggression:1 | 51.9% | 16.70 |
| lead | initiative:1 | 24.8% | 8.46 |
| route | mobility:1 | 38.9% | 8.38 |
| practice | precision:1 | 35.9% | 8.49 |
| priority | support:1 | 42.8% | 8.33 |
| cooperate | cooperation:1 | 35.5% | 11.18 |
| plan | planning:1 | 29.4% | 8.47 |
| notice | awareness:1 | 30.0% | 11.18 |
| challenge | challenge:1 | 35.5% | 11.30 |
| risk | risk:1 | 37.0% | 12.51 |
| adapt | planning:1, cooperation:0.5, awareness:0.5, challenge:0.5, risk:0.35 | 47.0% | 13.25 |

권장 후속은 거리를 다른 맥락에서 한 번 더 독립적으로 측정하는 문항 개정안의 비교 실험이다. 16문항을 유지한다면 중복 측정 문항 재배치가 필요하다. 공격성 단일 문항도 같은 검토가 필요하다. 단순 감점/결과 로테이션/동일 빈도 강제는 하지 않는다. 의미·측정 구조를 바꿀 때는 v1.2 등 새 버전, 기존 링크 복원, 서버 검증, 사용자 이해도 검사를 함께 설계해야 한다.

## 16문항·64선택지 검토

현재 구조: 플레이10/행동6 문항. 일상 주도성도 play 그룹에 속하지만 개인 성격 설명에서는 일상 맥락의 두 문항만 보조로 사용한다. 모든 문항은 실제 추천에 기여한다. 선택 방향의 명백한 역매핑은 찾지 못했다. 다만 tempo 마지막 선택의 결전 선호와 공격 빈도 혼합, cooperate의 일정 공유와 상호 지원 혼합, adapt의 5축 동시 변화는 구성 타당성 검토 대상이다. 근거 없이 원본 점수를 바꾸지 않았다.

### opening — 처음 함께하는 팀에서 일을 시작할 때, 나는?

1. 먼저 팀이 어떻게 움직이는지 살핀다 — initiative=0
2. 정해진 역할부터 맡아 시작한다 — initiative=33
3. 어디서 시작할지 의견을 낸다 — initiative=67
4. 먼저 움직여 시작을 이끈다 — initiative=100

### space — 팀 경기에서 상대와 어느 정도 거리를 두는 게 편한가요?

1. 상대와 바로 맞붙는 거리 — range=0
2. 조금 떨어져 바로 도울 수 있는 거리 — range=33
3. 한발 뒤에서 상황을 볼 수 있는 거리 — range=67
4. 멀리서 넓게 바라볼 수 있는 거리 — range=100

### movement — 경기 중 자리를 잡고 움직일 때, 어떤 방식이 즐거운가요?

1. 한곳에 자리 잡고 흐름을 만든다 — mobility=0
2. 필요한 순간에만 자리를 옮긴다 — mobility=33
3. 빈틈을 찾아 자주 자리를 바꾼다 — mobility=67
4. 여러 경로를 빠르게 오간다 — mobility=100

### focus — 새로운 취미를 배울 때 더 끌리는 활동은?

1. 전체 흐름을 느끼며 편하게 즐기기 — precision=0
2. 간단한 요령을 익혀 응용하기 — precision=33
3. 작은 차이를 비교하며 다듬기 — precision=67
4. 세밀한 손동작을 반복해 완성하기 — precision=100

### help — 팀 경기에서 어떤 순간에 가장 보람을 느끼나요?

1. 내 손으로 목표를 달성했을 때 — support=0
2. 상대가 하려던 일을 막았을 때 — support=33
3. 동료가 활약할 기회를 만들었을 때 — support=67
4. 위기에 놓인 동료를 구했을 때 — support=100

### tempo — 승부가 팽팽할 때, 어떤 흐름으로 풀어 가고 싶나요?

1. 기다리면서 상대의 빈틈을 찾는다 — aggression=0
2. 상대 움직임에 맞춰 조금씩 전진한다 — aggression=33
3. 계속 압박하며 주도권을 잡는다 — aggression=67
4. 한 번에 승부를 가를 기회를 노린다 — aggression=100

### lead — 함께 준비하는 모임에서 방향이 정해지지 않았다면?

1. 다른 사람의 제안을 먼저 들어본다 — initiative=0
2. 정해진 방향에 맞춰 역할을 맡는다 — initiative=33
3. 가능한 방향을 몇 가지 제안한다 — initiative=67
4. 먼저 방향을 제안하고 시작을 이끈다 — initiative=100

### route — 경기장을 이동할 때, 어떤 길이 마음에 드나요?

1. 한곳을 오래 지킬 수 있는 길 — mobility=0
2. 안전하게 오갈 수 있는 익숙한 길 — mobility=33
3. 높낮이를 활용해 돌아가는 길 — mobility=67
4. 여러 방향으로 계속 바꿔 갈 수 있는 길 — mobility=100

### practice — 게임 연습 시간이 생기면, 무엇을 해 보고 싶나요?

1. 경기 전체의 흐름을 읽어 본다 — precision=0
2. 기본 조작을 편하게 익힌다 — precision=33
3. 여러 동작을 이어서 연습한다 — precision=67
4. 어려운 조작 하나를 세밀하게 다듬는다 — precision=100

### priority — 중요한 순간에 기술을 한 번 쓸 수 있다면, 어디에 쓰고 싶나요?

1. 내가 직접 상대를 압박하는 데 — support=0
2. 앞을 막는 장애물을 치우는 데 — support=33
3. 팀이 움직일 공간을 만드는 데 — support=67
4. 동료가 실수한 상황을 수습하는 데 — support=100

### cooperate — 친구들과 여행할 때, 어떤 방식이 편한가요?

1. 각자 가고 싶은 곳을 자유롭게 다닌다 — cooperation=0
2. 주요 일정에서만 함께한다 — cooperation=33
3. 대부분의 일정을 함께 보낸다 — cooperation=67
4. 서로 필요한 것을 챙기며 움직인다 — cooperation=100

### plan — 처음 해 보는 일을 시작하기 전, 얼마나 준비하나요?

1. 일단 시작하고 하면서 익힌다 — planning=0
2. 큰 방향만 정해 둔다 — planning=33
3. 주요 순서와 할 일을 정리한다 — planning=67
4. 계획대로 안 될 때의 대안도 준비한다 — planning=100

### notice — 여럿이 함께하다 문제가 생기면, 가장 먼저 무엇을 살피나요?

1. 지금 내가 할 수 있는 일 — awareness=0
2. 눈앞에서 가장 크게 드러난 문제 — awareness=33
3. 주변 사람들이 어떻게 반응하는지 — awareness=67
4. 전체 상황과 이 문제가 미칠 영향 — awareness=100

### challenge — 취미에서 다음 목표를 정한다면, 무엇을 고르겠어요?

1. 익숙한 것을 편하게 즐긴다 — challenge=0
2. 잘하는 것에서 조금 더 나아간다 — challenge=33
3. 아직 해 보지 않은 방식을 배운다 — challenge=67
4. 실패할 수 있어도 어려운 목표에 도전한다 — challenge=100

### risk — 좋은 기회지만 결과를 장담할 수 없다면, 어떻게 할까요?

1. 지금의 확실한 선택을 유지한다 — risk=0
2. 실패해도 부담이 적으면 시도한다 — risk=33
3. 얻을 가능성을 보고 위험을 감수한다 — risk=67
4. 기회가 크다면 과감하게 뛰어든다 — risk=100

### adapt — 함께 정한 계획이 갑자기 바뀌면, 먼저 어떻게 하나요?

1. 원래 계획을 기준으로 다시 정리한다 — planning=100, cooperation=33, awareness=33, challenge=0, risk=10
2. 다른 사람들에게 필요한 것을 묻는다 — planning=67, cooperation=100, awareness=67, challenge=33, risk=30
3. 가능한 대안들을 비교해 본다 — planning=67, cooperation=67, awareness=100, challenge=67, risk=60
4. 새로운 방법을 직접 시도해 본다 — planning=0, cooperation=0, awareness=33, challenge=100, risk=95

## 영웅 프로필 근거 및 중복

저장된 공식 영웅 응답과 역할 일치, 11축 유한값/0~100 범위, 중복 ID를 전수 확인했다. 수치 프로필 자체는 HOW 편집 평가이며 과학적 정답이 아니다. 최신 공식 기술 운용과 각 수치의 정밀도는 추가 편집 검토가 필요하다. 이번 실행에서 모든 공식 페이지를 새로 요청하지 않고 저장된 응답을 재사용했다.

가장 가까운 쌍: genji/shion 0.0575, freja/sojourn 0.0814, baptiste/wuyang 0.0826. 완전히 동일한 벡터는 없다. 겐지/시온은 기동·근접·조작 특성이 실제로 유사할 수 있으므로 빈도를 맞추기 위한 임의 분리는 하지 않는다.

| 영웅 키 | 역할 검증 | 현재 평가 근거 | 출처 |
|---|---|---|---|
| ana | 지원 | 장거리 치유와 수면총을 통한 정밀한 개입 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/ana/) |
| anran | 공격 | 불꽃 기술을 연계하는 근접 압박 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/anran/) |
| ashe | 공격 | 소총 조준과 다이너마이트를 통한 공간 제어 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/ashe/) |
| baptiste | 지원 | 치유탄과 불사 장치를 함께 관리 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/baptiste/) |
| bastion | 공격 | 설정 전환으로 지속 화력을 배치 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/bastion/) |
| brigitte | 지원 | 방패와 근접 공격으로 아군을 보호 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/brigitte/) |
| cassidy | 공격 | 정확한 리볼버 사격과 구르기 타이밍 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/cassidy/) |
| dmon | 돌격 | 플라스마 세이버와 방어 장치의 전환 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/dmon/) |
| doctrine | 지원 | 생명력 관련 지원과 공격의 균형 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/doctrine/) |
| domina | 돌격 | 방벽 배열과 원거리 공간 관리 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/domina/) |
| doomfist | 돌격 | 진입과 이탈을 연결하는 이동 기술 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/doomfist/) |
| dva | 돌격 | 부스터 이동과 방어 매트릭스로 위협 차단 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/dva/) |
| echo | 공격 | 비행과 복제로 다양한 공격 흐름을 활용 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/echo/) |
| emre | 공격 | 점사 소총과 기동 기술을 연계 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/emre/) |
| freja | 공격 | 석궁 조준과 공중 이동의 결합 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/freja/) |
| genji | 공격 | 질풍참과 튕겨내기를 정교하게 연계 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/genji/) |
| hanzo | 공격 | 활의 투사체와 정보 화살을 통한 사격 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/hanzo/) |
| hazard | 돌격 | 도약과 지형 생성으로 진입 경로 개척 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/hazard/) |
| illari | 지원 | 태양 소총과 치유의 태양석 배치 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/illari/) |
| jetpack-cat | 지원 | 공중 이동과 아군 운반으로 지원 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/jetpack-cat/) |
| junker-queen | 돌격 | 근접 압박과 지휘의 외침을 연계 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/junker-queen/) |
| junkrat | 공격 | 폭탄의 간접 공격과 덫을 통한 경로 제어 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/junkrat/) |
| juno | 지원 | 기동성 높은 치유와 하이퍼 링 지원 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/juno/) |
| kiriko | 지원 | 정화와 순간 이동의 정확한 타이밍 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/kiriko/) |
| lifeweaver | 지원 | 구원의 손길과 연꽃 단상으로 아군 위치 보조 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/lifeweaver/) |
| lucio | 지원 | 벽 타기와 이동 속도·치유 전환 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/lucio/) |
| mauga | 돌격 | 쌍기관총의 지속 사격과 근거리 전진 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/mauga/) |
| mei | 공격 | 빙벽 배치와 급속 빙결로 공간을 조절 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/mei/) |
| mercy | 지원 | 수호천사 이동과 치유·공격력 지원 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/mercy/) |
| mizuki | 지원 | 영혼 계열 공격과 아군 치유의 전환 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/mizuki/) |
| moira | 지원 | 생체 에너지 자원과 구슬 경로 관리 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/moira/) |
| orisa | 돌격 | 방어 강화와 창을 활용한 전선 유지 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/orisa/) |
| pharah | 공격 | 공중 위치 선정과 로켓 폭발 범위 활용 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/pharah/) |
| ramattra | 돌격 | 원거리와 근거리 형태를 상황에 맞게 전환 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/ramattra/) |
| reaper | 공격 | 근접 산탄과 망령화 이탈의 타이밍 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/reaper/) |
| reinhardt | 돌격 | 방벽과 망치로 동료의 전진 공간 확보 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/reinhardt/) |
| roadhog | 돌격 | 갈고리 적중과 생존 자원 관리 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/roadhog/) |
| shion | 공격 | 기동 기술과 정밀 공격의 연계 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/shion/) |
| sierra | 공격 | 사격과 추적 도구를 통한 목표 집중 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/sierra/) |
| sigma | 돌격 | 이동 방벽과 강착·흡수의 자원 교대 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/sigma/) |
| sojourn | 공격 | 슬라이딩과 레일건 정밀 사격 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/sojourn/) |
| soldier-76 | 공격 | 질주와 소총, 생체장으로 독립적 위치 유지 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/soldier-76/) |
| sombra | 지원 | 해킹과 위치 이동을 활용한 지원·교란 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/sombra/) |
| symmetra | 공격 | 포탑·순간이동기 배치로 경로 설계 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/symmetra/) |
| torbjorn | 공격 | 포탑 배치와 과부하 타이밍 관리 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/torbjorn/) |
| tracer | 공격 | 점멸과 시간 역행으로 빠른 진입·복귀 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/tracer/) |
| vendetta | 공격 | 근접 무기와 진입 기술로 정면 압박 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/vendetta/) |
| venture | 공격 | 잠복과 드릴 이동으로 경로를 바꿈 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/venture/) |
| widowmaker | 공격 | 장거리 조준과 갈고리 위치 선정 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/widowmaker/) |
| winston | 돌격 | 도약과 방벽으로 팀의 진입 시점 조율 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/winston/) |
| wrecking-ball | 돌격 | 갈고리와 충돌 경로로 상대 진형 교란 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/wrecking-ball/) |
| wuyang | 지원 | 물결 계열 투사체와 치유 자원 관리 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/wuyang/) |
| zarya | 돌격 | 자신과 동료의 방벽 타이밍으로 에너지 관리 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/zarya/) |
| zenyatta | 지원 | 조화·부조화의 구슬과 원거리 사격의 결합 | [공식 근거](https://overwatch.blizzard.com/en-us/heroes/zenyatta/) |

## 실제 사용자 정확도와 변경 판단

실제 모스트/TOP3 선호/만족도 평가 자료는 제공되지 않았다. 개발자의 선호 영웅과 일치했다는 피드백은 정성적 사례로만 보며, 개인 원본 응답이 없어 재현 검증된 사용자 정확도로 계산하지 않는다. 외부 응답 수집/원격 저장 없음.

발견된 구현 오류는 없으므로 추천 공식과 프로필은 유지한다. 검증 가능한 개선은 개인 설명의 응답 근거 분리, 일상/게임 추론 분리, 중립 태그 중복 제거, 로컬 커버리지 실험 및 증거 보존이다. UI 추가 전후 동일 입력의 추천 영웅/점수/역할별 결과/공유 버전은 동일하다.
