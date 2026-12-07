# Hero Match 결과 통합 · 성향 분석 개선 (2026-12-07)

## 범위와 구현

- 상단 결과는 PC 이미지 / 정체성·작업 / 핵심 성향·추천 이유의 3영역 Grid. 601–1199px는 중간 2열, 600px 이하는 DOM 읽기 순서와 같은 단일 열이다. 핵심 성향과 추천 이유는 아래에 중복하지 않는다.
- 유형 설명은 기존 54개 영웅 프로필의 실제 11축에서 만든 4문장이다. 별도의 응답 기반 분석은 극단에서 먼 선호 3개, 플레이 방식, 협력 방식을 표시한다. 낮은 점수는 부족함이 아니라 다른 선호로 설명한다.
- 추천 이유는 실제 플레이 응답, 행동 응답, 기존 공식 기술 운용 근거의 3문장이다. 근접 축은 절대 차이 → 중립값과의 거리 → 고정 축 순서로 결정한다. 중립 구간(35–65)은 극단으로 표현하지 않는다. 설명은 템플릿이며 과학적 심리검사·실력 평가가 아니다.
- 새 네트워크 요청 및 생성형 AI API 없음. 추천·프로필·점수 계산 및 통계 저장 정책 불변. 16문항 /64선택지/10+6 계산 그룹/60:40 불변.
- 결과 모션은 하나의 requestAnimationFrame에서 800ms ease-out으로 레이더 polygon의 실제 points와 표시 점 cx/cy, 성향 막대와 적합도를 갱신한다. 격자·라벨·정확한 최종 터치 영역은 고정한다. 결과 DOM을 재사용하며 즐겨찾기·통계 필터 조작은 모션을 재시작하지 않는다. 숨김·취소·Reduced Motion에서는 최종 좌표로 복구한다. 모바일도 11개 점과 4개 폴리곤만 갱신하며 별도 반복 루프는 없다.
- 이미지는 원본 그대로 contain + 수평/수직 mask. 실패 시 기존 portrait를 1회 사용하고 추가 실패는 깨진 이미지 대신 alt를 유지한다. 새 이미지 생성 없음.
- 공식 사이트는 KO https://overwatch.nexon.com/ (공식 페이지와 Blizzard 상표 고지 확인), EN https://overwatch.blizzard.com/en-us/, JA https://overwatch.blizzard.com/ja-jp/. 언어에 맞춘 링크일 뿐 국가 추정은 하지 않는다. 새 탭 noopener noreferrer, 클라이언트 실행 기능 아님. Blizzard 웹 도구 직접 열기는 접근 오류였으므로 사용자 제공 공식 도메인을 사용했다.

## 문항 의미 검토

이번 추가 수정은 focus(조작 집중도)를 취미의 세밀함, lead(주도성)를 모임 준비 상황으로 표현했다. 게임 표현을 일상 상황으로 확장한 의미 변화이며, 점수가 같다는 사실만으로 심리학적 등가성이 검증된 것은 아니다. 다른 문항과 선택지의 수치·가중치는 보존했다. 다음은 16문항과 64선택지 전체의 현재 문구다.

### ko

**opening · 처음 함께하는 팀에서 일을 시작할 때, 나는?**

1. 먼저 팀이 어떻게 움직이는지 살핀다
2. 정해진 역할부터 맡아 시작한다
3. 어디서 시작할지 의견을 낸다
4. 먼저 움직여 시작을 이끈다

**space · 팀 경기에서 상대와 어느 정도 거리를 두는 게 편한가요?**

1. 상대와 바로 맞붙는 거리
2. 조금 떨어져 바로 도울 수 있는 거리
3. 한발 뒤에서 상황을 볼 수 있는 거리
4. 멀리서 넓게 바라볼 수 있는 거리

**movement · 경기 중 자리를 잡고 움직일 때, 어떤 방식이 즐거운가요?**

1. 한곳에 자리 잡고 흐름을 만든다
2. 필요한 순간에만 자리를 옮긴다
3. 빈틈을 찾아 자주 자리를 바꾼다
4. 여러 경로를 빠르게 오간다

**focus · 새로운 취미를 배울 때 더 끌리는 활동은?**

1. 전체 흐름을 느끼며 편하게 즐기기
2. 간단한 요령을 익혀 응용하기
3. 작은 차이를 비교하며 다듬기
4. 세밀한 손동작을 반복해 완성하기

**help · 팀 경기에서 어떤 순간에 가장 보람을 느끼나요?**

1. 내 손으로 목표를 달성했을 때
2. 상대가 하려던 일을 막았을 때
3. 동료가 활약할 기회를 만들었을 때
4. 위기에 놓인 동료를 구했을 때

**tempo · 승부가 팽팽할 때, 어떤 흐름으로 풀어 가고 싶나요?**

1. 기다리면서 상대의 빈틈을 찾는다
2. 상대 움직임에 맞춰 조금씩 전진한다
3. 계속 압박하며 주도권을 잡는다
4. 한 번에 승부를 가를 기회를 노린다

**lead · 함께 준비하는 모임에서 방향이 정해지지 않았다면?**

1. 다른 사람의 제안을 먼저 들어본다
2. 정해진 방향에 맞춰 역할을 맡는다
3. 가능한 방향을 몇 가지 제안한다
4. 먼저 방향을 제안하고 시작을 이끈다

**route · 경기장을 이동할 때, 어떤 길이 마음에 드나요?**

1. 한곳을 오래 지킬 수 있는 길
2. 안전하게 오갈 수 있는 익숙한 길
3. 높낮이를 활용해 돌아가는 길
4. 여러 방향으로 계속 바꿔 갈 수 있는 길

**practice · 게임 연습 시간이 생기면, 무엇을 해 보고 싶나요?**

1. 경기 전체의 흐름을 읽어 본다
2. 기본 조작을 편하게 익힌다
3. 여러 동작을 이어서 연습한다
4. 어려운 조작 하나를 세밀하게 다듬는다

**priority · 중요한 순간에 기술을 한 번 쓸 수 있다면, 어디에 쓰고 싶나요?**

1. 내가 직접 상대를 압박하는 데
2. 앞을 막는 장애물을 치우는 데
3. 팀이 움직일 공간을 만드는 데
4. 동료가 실수한 상황을 수습하는 데

**cooperate · 친구들과 여행할 때, 어떤 방식이 편한가요?**

1. 각자 가고 싶은 곳을 자유롭게 다닌다
2. 주요 일정에서만 함께한다
3. 대부분의 일정을 함께 보낸다
4. 서로 필요한 것을 챙기며 움직인다

**plan · 처음 해 보는 일을 시작하기 전, 얼마나 준비하나요?**

1. 일단 시작하고 하면서 익힌다
2. 큰 방향만 정해 둔다
3. 주요 순서와 할 일을 정리한다
4. 계획대로 안 될 때의 대안도 준비한다

**notice · 여럿이 함께하다 문제가 생기면, 가장 먼저 무엇을 살피나요?**

1. 지금 내가 할 수 있는 일
2. 눈앞에서 가장 크게 드러난 문제
3. 주변 사람들이 어떻게 반응하는지
4. 전체 상황과 이 문제가 미칠 영향

**challenge · 취미에서 다음 목표를 정한다면, 무엇을 고르겠어요?**

1. 익숙한 것을 편하게 즐긴다
2. 잘하는 것에서 조금 더 나아간다
3. 아직 해 보지 않은 방식을 배운다
4. 실패할 수 있어도 어려운 목표에 도전한다

**risk · 좋은 기회지만 결과를 장담할 수 없다면, 어떻게 할까요?**

1. 지금의 확실한 선택을 유지한다
2. 실패해도 부담이 적으면 시도한다
3. 얻을 가능성을 보고 위험을 감수한다
4. 기회가 크다면 과감하게 뛰어든다

**adapt · 함께 정한 계획이 갑자기 바뀌면, 먼저 어떻게 하나요?**

1. 원래 계획을 기준으로 다시 정리한다
2. 다른 사람들에게 필요한 것을 묻는다
3. 가능한 대안들을 비교해 본다
4. 새로운 방법을 직접 시도해 본다


### 이번 수정 전후 (ko)

- focus: 새로운 게임 조작을 익힐 때, 어떤 부분이 재미있나요? → 새로운 취미를 배울 때 더 끌리는 활동은?
  - 간단한 조작으로 바로 움직이는 것 → 전체 흐름을 느끼며 편하게 즐기기
  - 익숙한 동작을 안정적으로 반복하는 것 → 간단한 요령을 익혀 응용하기
  - 동작을 정확한 타이밍에 맞추는 것 → 작은 차이를 비교하며 다듬기
  - 작은 조작 오차까지 줄여 가는 것 → 세밀한 손동작을 반복해 완성하기
- lead: 팀의 계획이 막혔을 때, 나는 어떤 역할이 편한가요? → 함께 준비하는 모임에서 방향이 정해지지 않았다면?
  - 다른 사람의 판단을 뒷받침한다 → 다른 사람의 제안을 먼저 들어본다
  - 맡은 자리에서 흐름을 유지한다 → 정해진 방향에 맞춰 역할을 맡는다
  - 다른 방법을 제안하고 시도한다 → 가능한 방향을 몇 가지 제안한다
  - 내가 먼저 돌파구를 만들어 본다 → 먼저 방향을 제안하고 시작을 이끈다

### en

**opening · How do you get started with a new team?**

1. Watch how the team works first
2. Start with the role I am given
3. Suggest where to begin
4. Take the first step to get things moving

**space · How close to the action do you feel most comfortable?**

1. Right up close
2. Close enough to step in quickly
3. A little further back, with room to observe
4. Far back with a wide view

**movement · How do you enjoy moving around during a match?**

1. Settle into one position
2. Move when I need to
3. Reposition whenever an opening appears
4. Move quickly between different routes

**focus · When learning a hobby, what draws you in?**

1. Enjoying the overall flow casually
2. Applying a few simple techniques
3. Refining small differences
4. Perfecting precise movements through practice

**help · Which moment feels most rewarding in a team game?**

1. Completing an objective myself
2. Stopping the other team's plan
3. Creating an opening for a teammate
4. Helping a teammate out of danger

**tempo · In a close match, how do you like to set the pace?**

1. Wait and look for an opening
2. Respond to the opponent and advance gradually
3. Keep applying pressure
4. Commit to a decisive push

**lead · A group activity has no clear direction yet. What do you do?**

1. Hear others’ ideas first
2. Take a role once the direction is clear
3. Suggest a few possible directions
4. Propose a direction and get things started

**route · Which kind of route through an arena appeals to you?**

1. One where I can hold a position
2. A familiar, reliable route
3. A detour with different elevations
4. One with many chances to switch direction

**practice · What would you focus on during a practice session?**

1. Reading the overall flow of a match
2. Getting comfortable with the basics
3. Linking several actions together
4. Refining one demanding technique

**priority · If you could use one ability at a key moment, what would you use it for?**

1. Putting pressure on the opponent myself
2. Clearing what is blocking our progress
3. Making space for the team
4. Helping a teammate recover from a mistake

**cooperate · How do you prefer to spend a trip with friends?**

1. Explore independently
2. Meet up for the main activities
3. Spend most of the trip together
4. Keep checking what everyone needs

**plan · How much do you prepare before trying something unfamiliar?**

1. Start and learn along the way
2. Choose a general direction
3. Outline the main steps
4. Plan for alternatives as well

**notice · When a group runs into a problem, what do you look at first?**

1. What I can do right now
2. The most visible problem
3. How the people around me are reacting
4. The whole situation and what might happen next

**challenge · What would you choose as your next goal in a hobby?**

1. Enjoy something familiar
2. Build a little further on what I do well
3. Learn an approach I haven't tried
4. Try a difficult goal, even if I might fail

**risk · How do you approach a promising opportunity with an uncertain outcome?**

1. Stay with the reliable option
2. Try it if the downside is small
3. Accept the risk for what I could gain
4. Go for it if the opportunity is big enough

**adapt · What do you do first when a shared plan suddenly changes?**

1. Reorganize things around the original plan
2. Ask what the others need
3. Compare the available alternatives
4. Try a new way myself


### 이번 수정 전후 (en)

- focus: What do you enjoy when learning new game controls? → When learning a hobby, what draws you in?
  - Getting going with simple controls → Enjoying the overall flow casually
  - Repeating familiar actions consistently → Applying a few simple techniques
  - Getting the timing just right → Refining small differences
  - Fine-tuning even the smallest inputs → Perfecting precise movements through practice
- lead: When the team's plan stalls, what role feels natural to you? → A group activity has no clear direction yet. What do you do?
  - Support someone else's decision → Hear others’ ideas first
  - Keep things steady in my own area → Take a role once the direction is clear
  - Suggest and test another approach → Suggest a few possible directions
  - Take the lead in finding a way through → Propose a direction and get things started

### ja

**opening · 初めて組むチームで、どう動き始めますか？**

1. まずチームの動き方を見る
2. 決まった役割から始める
3. どこから始めるか提案する
4. 自分から動いてきっかけをつくる

**space · チーム対戦では、相手とどのくらいの距離が落ち着きますか？**

1. 相手とすぐに向き合える距離
2. 少し離れてすぐに加われる距離
3. 一歩引いて状況を見られる距離
4. 遠くから広く見渡せる距離

**movement · 対戦中は、どんな動き方を楽しみたいですか？**

1. 一つの場所に腰を据える
2. 必要なときに場所を変える
3. 隙を見つけてこまめに移動する
4. 複数のルートを素早く行き来する

**focus · 新しい趣味を学ぶなら、どんな活動に惹かれますか？**

1. 全体の流れを気楽に楽しむ
2. 簡単なコツを覚えて応用する
3. 小さな違いを比べて磨く
4. 細かな動作を繰り返して仕上げる

**help · チーム対戦で、どんな瞬間に一番やりがいを感じますか？**

1. 自分の手で目標を達成したとき
2. 相手の狙いを止めたとき
3. 仲間が活躍するきっかけをつくったとき
4. ピンチの仲間を助けたとき

**tempo · 接戦では、どんなペースで進めたいですか？**

1. 待ちながら相手の隙を探す
2. 相手の動きに合わせて少しずつ前に出る
3. 圧力をかけ続ける
4. 一気に勝負を決める機会を狙う

**lead · 皆で準備する集まりの方向が決まらないときは？**

1. まず皆の提案を聞く
2. 方針が決まったら役割を担う
3. いくつかの方向を提案する
4. 先に方向を示して動き始める

**route · 対戦エリアを移動するとき、どんなルートを選びたいですか？**

1. 一つの場所を長く守れるルート
2. 安全に行き来できる慣れたルート
3. 高低差を使って回り込めるルート
4. 何度も進む方向を変えられるルート

**practice · ゲームの練習時間があれば、何に取り組みたいですか？**

1. 試合全体の流れを読む
2. 基本操作に慣れる
3. 複数の動作をつなげる
4. 難しい操作を一つ、細かく磨く

**priority · 大事な場面で一度だけスキルを使えるなら、何に使いたいですか？**

1. 自分で相手に圧力をかける
2. 進行を妨げるものを取り除く
3. チームが動ける空間をつくる
4. 仲間のミスをカバーする

**cooperate · 友人との旅行では、どんな過ごし方が落ち着きますか？**

1. それぞれ自由に行きたい場所を回る
2. 主な予定のときに合流する
3. ほとんどの予定を一緒に過ごす
4. 互いに必要なことを気にかけながら動く

**plan · 初めてのことに取り組む前に、どのくらい準備しますか？**

1. まず始めて、やりながら覚える
2. 大まかな方向だけ決めておく
3. 主な手順とやることを整理する
4. 予定どおりにいかない場合も考える

**notice · みんなで何かをしていて問題が起きたら、まず何を見ますか？**

1. 今、自分にできること
2. 目の前で一番目立つ問題
3. 周りの人がどう反応しているか
4. 全体の状況と、その後への影響

**challenge · 趣味の次の目標には、何を選びますか？**

1. 慣れたことを気楽に楽しむ
2. 得意なことを少し広げる
3. まだ試していない方法を学ぶ
4. 失敗するかもしれなくても難しい目標に挑む

**risk · よい機会でも結果が分からないとき、どうしますか？**

1. 今の確実な選択を続ける
2. 失敗したときの負担が小さければ試す
3. 得られる可能性を見てリスクを受け入れる
4. 大きな機会なら思い切って飛び込む

**adapt · みんなで決めた計画が急に変わったら、まずどうしますか？**

1. 元の計画をもとに整理し直す
2. ほかの人に必要なことを聞く
3. 選べる代案を比べる
4. 新しい方法を自分で試す


### 이번 수정 전후 (ja)

- focus: 新しいゲーム操作を覚えるとき、何を楽しみますか？ → 新しい趣味を学ぶなら、どんな活動に惹かれますか？
  - 簡単な操作ですぐに動けること → 全体の流れを気楽に楽しむ
  - 慣れた動作を安定して繰り返すこと → 簡単なコツを覚えて応用する
  - 動作のタイミングを合わせること → 小さな違いを比べて磨く
  - 細かな操作のずれを減らすこと → 細かな動作を繰り返して仕上げる
- lead: チームの作戦が行き詰まったら、どんな役回りがしっくりきますか？ → 皆で準備する集まりの方向が決まらないときは？
  - ほかの人の判断を支える → まず皆の提案を聞く
  - 自分の持ち場を安定させる → 方針が決まったら役割を担う
  - 別の方法を提案して試す → いくつかの方向を提案する
  - 自分から突破口をつくりにいく → 先に方向を示して動き始める
## 변경 파일

- src/models/heroMatchAnalysisModel.js: 결정론적 설명 생성 전용 모듈 (추천 계산과 분리).
- src/views/heroMatchResultView.js: 상단 통합 패널, 유형 분석, 공식 링크 및 결과 순서.
- src/views/heroMatchRadarView.js / heroMatchResultMotion.js: 실제 좌표 전개, 값·선호 설명, 취소/접근성.
- src/views/heroMatchCommon.js: 기존 초상화 fallback.
- src/styles/heroMatch.css: 반응형 Grid, 양축 마스크, 공통 스타일/모션.
- src/data/heroMatchQuestions.js / src/i18n/heroMatch.js: 일상 상황 2문항 문구, KO/EN/JA 표시 문구.
- src/controllers/heroMatchController.js, src/views/mainMenuView.js, mainNavigationAppearance.js, src/styles/navigationPolish.css, src/main.js: 앞서 요청한 동일 메뉴 재클릭/재검사 및 메뉴 스타일. 다른 메뉴의 라우터 정책 보존.
- tests/heroMatchAnalysis.test.js / heroMatchNavigation.test.js / heroMatchUX.test.js / heroMatchView.test.js: 설명·원본 점수·메뉴·재검사·결과 안정성 회귀 검증.

## 실제 검증과 한계

- npm test: 540/540 통과. 이후 표시 문장 위치/문법 및 레이더 설명 변경 후 관련 18/18 재검증. 프로필/가중치 원본 불변을 1,024개 응답 조합으로 비교.
- npm run build 통과 (기존 큰 번들 경고 유지), npm run verify:pages 통과 (base=/HOW/, 26 assets). git diff --check 오류 없음 (기존 CRLF 경고만).
- Chrome에서 320/375/390/430/768/1024/1440/1920 × KO/EN/JA의 24조합 확인. 결과 패널 내 core/why 각각 1개, 11개 실제 축, 공식 링크 보안 속성, 가로 넘침 없음. Reduced Motion은 최종 좌표를 즉시 표시.
- 일반 모션에서 390/1440의 16문항 완료→재검사→재완료→메뉴 홈 왕복 확인. 같은 응답 결과 72.0%, 새 검사 ID, 답변 초기화, 상단 메뉴 10회 재클릭에도 시작 화면 DOM/로고 안정, 브라우저 오류 없음.
- 390/1440에서 requestAnimationFrame 연속 좌표 JSON과 최초/중간/최종 PNG 확보. 10개 이상 서로 다른 실제 polygon points 확인, 완료 후 즐겨찾기 클릭에서 좌표/모션 재실행 없음. 정적인 완성 스크린샷만으로 판정하지 않음.
- 브라우저 API는 저장된 실제 QA 응답으로 고정했다. 라이브 통계 서버를 배포하거나 국가 통계를 가상 생성하지 않았다. 실제 DB 연결은 기존 설정 준비 상태를 그대로 표시한다.
- 네이티브 모바일 실기기가 아닌 Chrome 모바일 터치/뷰포트 에뮬레이션이다. 심리학적 타당성, 실제 게임 실력, 국가 대표성을 주장하지 않는다.

증거: `.artifacts/hero-match-type/after/checks.json`, `390-motion.json`, `1440-motion.json`, `*-motion-initial/middle/final.png`, `.artifacts/hero-match-type/flow` 및 테스트 로그. 수정 전: `.artifacts/hero-match-nav/before/390-ko-result.png`, `1440-ko-result.png`. 수정 후: `.artifacts/hero-match-type/after/*-motion-final.png`.

로컬 수정만 수행. Commit/Push/배포/워크플로/원격 통계 저장은 실행하지 않았다.
