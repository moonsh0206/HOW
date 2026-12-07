// Copy only: scoring groups, vectors and weights remain unchanged.
export const PLAY_DIMENSIONS=["aggression","initiative","mobility","range","precision","support"];
export const BEHAVIOR_DIMENSIONS=["cooperation","planning","awareness","challenge","risk"];
export const HERO_MATCH_QUESTIONS=[
 {
  "id": "opening",
  "group": "play",
  "weights": {
   "initiative": 1
  },
  "prompt": {
   "ko": "처음 함께하는 팀에서 일을 시작할 때, 나는?",
   "en": "How do you get started with a new team?",
   "ja": "初めて組むチームで、どう動き始めますか？"
  },
  "options": [
   {
    "label": {
     "ko": "먼저 팀이 어떻게 움직이는지 살핀다",
     "en": "Watch how the team works first",
     "ja": "まずチームの動き方を見る"
    },
    "traits": {
     "initiative": 0
    }
   },
   {
    "label": {
     "ko": "정해진 역할부터 맡아 시작한다",
     "en": "Start with the role I am given",
     "ja": "決まった役割から始める"
    },
    "traits": {
     "initiative": 33
    }
   },
   {
    "label": {
     "ko": "어디서 시작할지 의견을 낸다",
     "en": "Suggest where to begin",
     "ja": "どこから始めるか提案する"
    },
    "traits": {
     "initiative": 67
    }
   },
   {
    "label": {
     "ko": "먼저 움직여 시작을 이끈다",
     "en": "Take the first step to get things moving",
     "ja": "自分から動いてきっかけをつくる"
    },
    "traits": {
     "initiative": 100
    }
   }
  ]
 },
 {
  "id": "space",
  "group": "play",
  "weights": {
   "range": 1
  },
  "prompt": {
   "ko": "팀 경기에서 상대와 어느 정도 거리를 두는 게 편한가요?",
   "en": "How close to the action do you feel most comfortable?",
   "ja": "チーム対戦では、相手とどのくらいの距離が落ち着きますか？"
  },
  "options": [
   {
    "label": {
     "ko": "상대와 바로 맞붙는 거리",
     "en": "Right up close",
     "ja": "相手とすぐに向き合える距離"
    },
    "traits": {
     "range": 0
    }
   },
   {
    "label": {
     "ko": "조금 떨어져 바로 도울 수 있는 거리",
     "en": "Close enough to step in quickly",
     "ja": "少し離れてすぐに加われる距離"
    },
    "traits": {
     "range": 33
    }
   },
   {
    "label": {
     "ko": "한발 뒤에서 상황을 볼 수 있는 거리",
     "en": "A little further back, with room to observe",
     "ja": "一歩引いて状況を見られる距離"
    },
    "traits": {
     "range": 67
    }
   },
   {
    "label": {
     "ko": "멀리서 넓게 바라볼 수 있는 거리",
     "en": "Far back with a wide view",
     "ja": "遠くから広く見渡せる距離"
    },
    "traits": {
     "range": 100
    }
   }
  ]
 },
 {
  "id": "movement",
  "group": "play",
  "weights": {
   "mobility": 1
  },
  "prompt": {
   "ko": "경기 중 자리를 잡고 움직일 때, 어떤 방식이 즐거운가요?",
   "en": "How do you enjoy moving around during a match?",
   "ja": "対戦中は、どんな動き方を楽しみたいですか？"
  },
  "options": [
   {
    "label": {
     "ko": "한곳에 자리 잡고 흐름을 만든다",
     "en": "Settle into one position",
     "ja": "一つの場所に腰を据える"
    },
    "traits": {
     "mobility": 0
    }
   },
   {
    "label": {
     "ko": "필요한 순간에만 자리를 옮긴다",
     "en": "Move when I need to",
     "ja": "必要なときに場所を変える"
    },
    "traits": {
     "mobility": 33
    }
   },
   {
    "label": {
     "ko": "빈틈을 찾아 자주 자리를 바꾼다",
     "en": "Reposition whenever an opening appears",
     "ja": "隙を見つけてこまめに移動する"
    },
    "traits": {
     "mobility": 67
    }
   },
   {
    "label": {
     "ko": "여러 경로를 빠르게 오간다",
     "en": "Move quickly between different routes",
     "ja": "複数のルートを素早く行き来する"
    },
    "traits": {
     "mobility": 100
    }
   }
  ]
 },
 {
  "id": "focus",
  "group": "play",
  "weights": {
   "precision": 1
  },
  "prompt": {
   "ko": "새로운 취미를 배울 때 더 끌리는 활동은?",
   "en": "When learning a hobby, what draws you in?",
   "ja": "新しい趣味を学ぶなら、どんな活動に惹かれますか？"
  },
  "options": [
   {
    "label": {
     "ko": "전체 흐름을 느끼며 편하게 즐기기",
     "en": "Enjoying the overall flow casually",
     "ja": "全体の流れを気楽に楽しむ"
    },
    "traits": {
     "precision": 0
    }
   },
   {
    "label": {
     "ko": "간단한 요령을 익혀 응용하기",
     "en": "Applying a few simple techniques",
     "ja": "簡単なコツを覚えて応用する"
    },
    "traits": {
     "precision": 33
    }
   },
   {
    "label": {
     "ko": "작은 차이를 비교하며 다듬기",
     "en": "Refining small differences",
     "ja": "小さな違いを比べて磨く"
    },
    "traits": {
     "precision": 67
    }
   },
   {
    "label": {
     "ko": "세밀한 손동작을 반복해 완성하기",
     "en": "Perfecting precise movements through practice",
     "ja": "細かな動作を繰り返して仕上げる"
    },
    "traits": {
     "precision": 100
    }
   }
  ]
 },
 {
  "id": "help",
  "group": "play",
  "weights": {
   "support": 1
  },
  "prompt": {
   "ko": "팀 경기에서 어떤 순간에 가장 보람을 느끼나요?",
   "en": "Which moment feels most rewarding in a team game?",
   "ja": "チーム対戦で、どんな瞬間に一番やりがいを感じますか？"
  },
  "options": [
   {
    "label": {
     "ko": "내 손으로 목표를 달성했을 때",
     "en": "Completing an objective myself",
     "ja": "自分の手で目標を達成したとき"
    },
    "traits": {
     "support": 0
    }
   },
   {
    "label": {
     "ko": "상대가 하려던 일을 막았을 때",
     "en": "Stopping the other team's plan",
     "ja": "相手の狙いを止めたとき"
    },
    "traits": {
     "support": 33
    }
   },
   {
    "label": {
     "ko": "동료가 활약할 기회를 만들었을 때",
     "en": "Creating an opening for a teammate",
     "ja": "仲間が活躍するきっかけをつくったとき"
    },
    "traits": {
     "support": 67
    }
   },
   {
    "label": {
     "ko": "위기에 놓인 동료를 구했을 때",
     "en": "Helping a teammate out of danger",
     "ja": "ピンチの仲間を助けたとき"
    },
    "traits": {
     "support": 100
    }
   }
  ]
 },
 {
  "id": "tempo",
  "group": "play",
  "weights": {
   "aggression": 1
  },
  "prompt": {
   "ko": "승부가 팽팽할 때, 어떤 흐름으로 풀어 가고 싶나요?",
   "en": "In a close match, how do you like to set the pace?",
   "ja": "接戦では、どんなペースで進めたいですか？"
  },
  "options": [
   {
    "label": {
     "ko": "기다리면서 상대의 빈틈을 찾는다",
     "en": "Wait and look for an opening",
     "ja": "待ちながら相手の隙を探す"
    },
    "traits": {
     "aggression": 0
    }
   },
   {
    "label": {
     "ko": "상대 움직임에 맞춰 조금씩 전진한다",
     "en": "Respond to the opponent and advance gradually",
     "ja": "相手の動きに合わせて少しずつ前に出る"
    },
    "traits": {
     "aggression": 33
    }
   },
   {
    "label": {
     "ko": "계속 압박하며 주도권을 잡는다",
     "en": "Keep applying pressure",
     "ja": "圧力をかけ続ける"
    },
    "traits": {
     "aggression": 67
    }
   },
   {
    "label": {
     "ko": "한 번에 승부를 가를 기회를 노린다",
     "en": "Commit to a decisive push",
     "ja": "一気に勝負を決める機会を狙う"
    },
    "traits": {
     "aggression": 100
    }
   }
  ]
 },
 {
  "id": "lead",
  "group": "play",
  "weights": {
   "initiative": 1
  },
  "prompt": {
   "ko": "함께 준비하는 모임에서 방향이 정해지지 않았다면?",
   "en": "A group activity has no clear direction yet. What do you do?",
   "ja": "皆で準備する集まりの方向が決まらないときは？"
  },
  "options": [
   {
    "label": {
     "ko": "다른 사람의 제안을 먼저 들어본다",
     "en": "Hear others’ ideas first",
     "ja": "まず皆の提案を聞く"
    },
    "traits": {
     "initiative": 0
    }
   },
   {
    "label": {
     "ko": "정해진 방향에 맞춰 역할을 맡는다",
     "en": "Take a role once the direction is clear",
     "ja": "方針が決まったら役割を担う"
    },
    "traits": {
     "initiative": 33
    }
   },
   {
    "label": {
     "ko": "가능한 방향을 몇 가지 제안한다",
     "en": "Suggest a few possible directions",
     "ja": "いくつかの方向を提案する"
    },
    "traits": {
     "initiative": 67
    }
   },
   {
    "label": {
     "ko": "먼저 방향을 제안하고 시작을 이끈다",
     "en": "Propose a direction and get things started",
     "ja": "先に方向を示して動き始める"
    },
    "traits": {
     "initiative": 100
    }
   }
  ]
 },
 {
  "id": "route",
  "group": "play",
  "weights": {
   "mobility": 1
  },
  "prompt": {
   "ko": "경기장을 이동할 때, 어떤 길이 마음에 드나요?",
   "en": "Which kind of route through an arena appeals to you?",
   "ja": "対戦エリアを移動するとき、どんなルートを選びたいですか？"
  },
  "options": [
   {
    "label": {
     "ko": "한곳을 오래 지킬 수 있는 길",
     "en": "One where I can hold a position",
     "ja": "一つの場所を長く守れるルート"
    },
    "traits": {
     "mobility": 0
    }
   },
   {
    "label": {
     "ko": "안전하게 오갈 수 있는 익숙한 길",
     "en": "A familiar, reliable route",
     "ja": "安全に行き来できる慣れたルート"
    },
    "traits": {
     "mobility": 33
    }
   },
   {
    "label": {
     "ko": "높낮이를 활용해 돌아가는 길",
     "en": "A detour with different elevations",
     "ja": "高低差を使って回り込めるルート"
    },
    "traits": {
     "mobility": 67
    }
   },
   {
    "label": {
     "ko": "여러 방향으로 계속 바꿔 갈 수 있는 길",
     "en": "One with many chances to switch direction",
     "ja": "何度も進む方向を変えられるルート"
    },
    "traits": {
     "mobility": 100
    }
   }
  ]
 },
 {
  "id": "practice",
  "group": "play",
  "weights": {
   "precision": 1
  },
  "prompt": {
   "ko": "게임 연습 시간이 생기면, 무엇을 해 보고 싶나요?",
   "en": "What would you focus on during a practice session?",
   "ja": "ゲームの練習時間があれば、何に取り組みたいですか？"
  },
  "options": [
   {
    "label": {
     "ko": "경기 전체의 흐름을 읽어 본다",
     "en": "Reading the overall flow of a match",
     "ja": "試合全体の流れを読む"
    },
    "traits": {
     "precision": 0
    }
   },
   {
    "label": {
     "ko": "기본 조작을 편하게 익힌다",
     "en": "Getting comfortable with the basics",
     "ja": "基本操作に慣れる"
    },
    "traits": {
     "precision": 33
    }
   },
   {
    "label": {
     "ko": "여러 동작을 이어서 연습한다",
     "en": "Linking several actions together",
     "ja": "複数の動作をつなげる"
    },
    "traits": {
     "precision": 67
    }
   },
   {
    "label": {
     "ko": "어려운 조작 하나를 세밀하게 다듬는다",
     "en": "Refining one demanding technique",
     "ja": "難しい操作を一つ、細かく磨く"
    },
    "traits": {
     "precision": 100
    }
   }
  ]
 },
 {
  "id": "priority",
  "group": "play",
  "weights": {
   "support": 1
  },
  "prompt": {
   "ko": "중요한 순간에 기술을 한 번 쓸 수 있다면, 어디에 쓰고 싶나요?",
   "en": "If you could use one ability at a key moment, what would you use it for?",
   "ja": "大事な場面で一度だけスキルを使えるなら、何に使いたいですか？"
  },
  "options": [
   {
    "label": {
     "ko": "내가 직접 상대를 압박하는 데",
     "en": "Putting pressure on the opponent myself",
     "ja": "自分で相手に圧力をかける"
    },
    "traits": {
     "support": 0
    }
   },
   {
    "label": {
     "ko": "앞을 막는 장애물을 치우는 데",
     "en": "Clearing what is blocking our progress",
     "ja": "進行を妨げるものを取り除く"
    },
    "traits": {
     "support": 33
    }
   },
   {
    "label": {
     "ko": "팀이 움직일 공간을 만드는 데",
     "en": "Making space for the team",
     "ja": "チームが動ける空間をつくる"
    },
    "traits": {
     "support": 67
    }
   },
   {
    "label": {
     "ko": "동료가 실수한 상황을 수습하는 데",
     "en": "Helping a teammate recover from a mistake",
     "ja": "仲間のミスをカバーする"
    },
    "traits": {
     "support": 100
    }
   }
  ]
 },
 {
  "id": "cooperate",
  "group": "behavior",
  "weights": {
   "cooperation": 1
  },
  "prompt": {
   "ko": "친구들과 여행할 때, 어떤 방식이 편한가요?",
   "en": "How do you prefer to spend a trip with friends?",
   "ja": "友人との旅行では、どんな過ごし方が落ち着きますか？"
  },
  "options": [
   {
    "label": {
     "ko": "각자 가고 싶은 곳을 자유롭게 다닌다",
     "en": "Explore independently",
     "ja": "それぞれ自由に行きたい場所を回る"
    },
    "traits": {
     "cooperation": 0
    }
   },
   {
    "label": {
     "ko": "주요 일정에서만 함께한다",
     "en": "Meet up for the main activities",
     "ja": "主な予定のときに合流する"
    },
    "traits": {
     "cooperation": 33
    }
   },
   {
    "label": {
     "ko": "대부분의 일정을 함께 보낸다",
     "en": "Spend most of the trip together",
     "ja": "ほとんどの予定を一緒に過ごす"
    },
    "traits": {
     "cooperation": 67
    }
   },
   {
    "label": {
     "ko": "서로 필요한 것을 챙기며 움직인다",
     "en": "Keep checking what everyone needs",
     "ja": "互いに必要なことを気にかけながら動く"
    },
    "traits": {
     "cooperation": 100
    }
   }
  ]
 },
 {
  "id": "plan",
  "group": "behavior",
  "weights": {
   "planning": 1
  },
  "prompt": {
   "ko": "처음 해 보는 일을 시작하기 전, 얼마나 준비하나요?",
   "en": "How much do you prepare before trying something unfamiliar?",
   "ja": "初めてのことに取り組む前に、どのくらい準備しますか？"
  },
  "options": [
   {
    "label": {
     "ko": "일단 시작하고 하면서 익힌다",
     "en": "Start and learn along the way",
     "ja": "まず始めて、やりながら覚える"
    },
    "traits": {
     "planning": 0
    }
   },
   {
    "label": {
     "ko": "큰 방향만 정해 둔다",
     "en": "Choose a general direction",
     "ja": "大まかな方向だけ決めておく"
    },
    "traits": {
     "planning": 33
    }
   },
   {
    "label": {
     "ko": "주요 순서와 할 일을 정리한다",
     "en": "Outline the main steps",
     "ja": "主な手順とやることを整理する"
    },
    "traits": {
     "planning": 67
    }
   },
   {
    "label": {
     "ko": "계획대로 안 될 때의 대안도 준비한다",
     "en": "Plan for alternatives as well",
     "ja": "予定どおりにいかない場合も考える"
    },
    "traits": {
     "planning": 100
    }
   }
  ]
 },
 {
  "id": "notice",
  "group": "behavior",
  "weights": {
   "awareness": 1
  },
  "prompt": {
   "ko": "여럿이 함께하다 문제가 생기면, 가장 먼저 무엇을 살피나요?",
   "en": "When a group runs into a problem, what do you look at first?",
   "ja": "みんなで何かをしていて問題が起きたら、まず何を見ますか？"
  },
  "options": [
   {
    "label": {
     "ko": "지금 내가 할 수 있는 일",
     "en": "What I can do right now",
     "ja": "今、自分にできること"
    },
    "traits": {
     "awareness": 0
    }
   },
   {
    "label": {
     "ko": "눈앞에서 가장 크게 드러난 문제",
     "en": "The most visible problem",
     "ja": "目の前で一番目立つ問題"
    },
    "traits": {
     "awareness": 33
    }
   },
   {
    "label": {
     "ko": "주변 사람들이 어떻게 반응하는지",
     "en": "How the people around me are reacting",
     "ja": "周りの人がどう反応しているか"
    },
    "traits": {
     "awareness": 67
    }
   },
   {
    "label": {
     "ko": "전체 상황과 이 문제가 미칠 영향",
     "en": "The whole situation and what might happen next",
     "ja": "全体の状況と、その後への影響"
    },
    "traits": {
     "awareness": 100
    }
   }
  ]
 },
 {
  "id": "challenge",
  "group": "behavior",
  "weights": {
   "challenge": 1
  },
  "prompt": {
   "ko": "취미에서 다음 목표를 정한다면, 무엇을 고르겠어요?",
   "en": "What would you choose as your next goal in a hobby?",
   "ja": "趣味の次の目標には、何を選びますか？"
  },
  "options": [
   {
    "label": {
     "ko": "익숙한 것을 편하게 즐긴다",
     "en": "Enjoy something familiar",
     "ja": "慣れたことを気楽に楽しむ"
    },
    "traits": {
     "challenge": 0
    }
   },
   {
    "label": {
     "ko": "잘하는 것에서 조금 더 나아간다",
     "en": "Build a little further on what I do well",
     "ja": "得意なことを少し広げる"
    },
    "traits": {
     "challenge": 33
    }
   },
   {
    "label": {
     "ko": "아직 해 보지 않은 방식을 배운다",
     "en": "Learn an approach I haven't tried",
     "ja": "まだ試していない方法を学ぶ"
    },
    "traits": {
     "challenge": 67
    }
   },
   {
    "label": {
     "ko": "실패할 수 있어도 어려운 목표에 도전한다",
     "en": "Try a difficult goal, even if I might fail",
     "ja": "失敗するかもしれなくても難しい目標に挑む"
    },
    "traits": {
     "challenge": 100
    }
   }
  ]
 },
 {
  "id": "risk",
  "group": "behavior",
  "weights": {
   "risk": 1
  },
  "prompt": {
   "ko": "좋은 기회지만 결과를 장담할 수 없다면, 어떻게 할까요?",
   "en": "How do you approach a promising opportunity with an uncertain outcome?",
   "ja": "よい機会でも結果が分からないとき、どうしますか？"
  },
  "options": [
   {
    "label": {
     "ko": "지금의 확실한 선택을 유지한다",
     "en": "Stay with the reliable option",
     "ja": "今の確実な選択を続ける"
    },
    "traits": {
     "risk": 0
    }
   },
   {
    "label": {
     "ko": "실패해도 부담이 적으면 시도한다",
     "en": "Try it if the downside is small",
     "ja": "失敗したときの負担が小さければ試す"
    },
    "traits": {
     "risk": 33
    }
   },
   {
    "label": {
     "ko": "얻을 가능성을 보고 위험을 감수한다",
     "en": "Accept the risk for what I could gain",
     "ja": "得られる可能性を見てリスクを受け入れる"
    },
    "traits": {
     "risk": 67
    }
   },
   {
    "label": {
     "ko": "기회가 크다면 과감하게 뛰어든다",
     "en": "Go for it if the opportunity is big enough",
     "ja": "大きな機会なら思い切って飛び込む"
    },
    "traits": {
     "risk": 100
    }
   }
  ]
 },
 {
  "id": "adapt",
  "group": "behavior",
  "weights": {
   "planning": 1,
   "cooperation": 0.5,
   "awareness": 0.5,
   "challenge": 0.5,
   "risk": 0.35
  },
  "prompt": {
   "ko": "함께 정한 계획이 갑자기 바뀌면, 먼저 어떻게 하나요?",
   "en": "What do you do first when a shared plan suddenly changes?",
   "ja": "みんなで決めた計画が急に変わったら、まずどうしますか？"
  },
  "options": [
   {
    "label": {
     "ko": "원래 계획을 기준으로 다시 정리한다",
     "en": "Reorganize things around the original plan",
     "ja": "元の計画をもとに整理し直す"
    },
    "traits": {
     "planning": 100,
     "cooperation": 33,
     "awareness": 33,
     "challenge": 0,
     "risk": 10
    }
   },
   {
    "label": {
     "ko": "다른 사람들에게 필요한 것을 묻는다",
     "en": "Ask what the others need",
     "ja": "ほかの人に必要なことを聞く"
    },
    "traits": {
     "planning": 67,
     "cooperation": 100,
     "awareness": 67,
     "challenge": 33,
     "risk": 30
    }
   },
   {
    "label": {
     "ko": "가능한 대안들을 비교해 본다",
     "en": "Compare the available alternatives",
     "ja": "選べる代案を比べる"
    },
    "traits": {
     "planning": 67,
     "cooperation": 67,
     "awareness": 100,
     "challenge": 67,
     "risk": 60
    }
   },
   {
    "label": {
     "ko": "새로운 방법을 직접 시도해 본다",
     "en": "Try a new way myself",
     "ja": "新しい方法を自分で試す"
    },
    "traits": {
     "planning": 0,
     "cooperation": 0,
     "awareness": 33,
     "challenge": 100,
     "risk": 95
    }
   }
  ]
 }
];
