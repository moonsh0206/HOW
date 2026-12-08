import {userTraits,validateAnswers} from '../domain/heroMatch.js';
import {BEHAVIOR_DIMENSIONS,HERO_MATCH_QUESTIONS} from '../data/heroMatchQuestions.js';
import {traitFeatureName} from '../data/heroMatchNarratives.js';
const titles={
 planner:['흐름을 살피는 준비형 탐색가','A thoughtful, prepared explorer','流れを見て準備する探究者'],
 pioneer:['가능성을 여는 주도적 탐색가','An explorer who opens possibilities','可能性を開く探究者'],
 partner:['함께 답을 찾는 조율가','A collaborator who finds answers together','共に答えを探す調整役'],
 independent:['자신의 호흡을 지키는 탐색가','An explorer with an independent rhythm','自分のペースで進む探究者'],
 adaptable:['상황에 맞춰 균형을 찾는 탐색가','An explorer who balances the situation','状況に合わせバランスを取る探究者']};
const opening=[
 ['새로운 팀에서는 먼저 함께 움직이는 방식을 살펴보는 쪽을 골랐어요.','In a new team, you chose to observe how people work together first.','新しいチームでは、まず皆の動き方を観察する選択をしました。'],
 ['새로운 팀에서는 정해진 역할부터 맡아 시작하는 쪽을 골랐어요.','In a new team, you chose to begin with an assigned role.','新しいチームでは、決まった役割から始める選択をしました。'],
 ['새로운 팀에서는 어디서 시작할지 먼저 의견을 내는 쪽을 골랐어요.','In a new team, you chose to suggest where to begin.','新しいチームでは、どこから始めるか提案する選択をしました。'],
 ['새로운 팀에서는 먼저 움직여 출발을 이끄는 쪽을 골랐어요.','In a new team, you chose to take the first step to get things moving.','新しいチームでは、自分から動いてきっかけをつくる選択をしました。']];
// Challenge and uncertainty are distinct preferences, so mixed directions remain explicit.
const exploration={
 'high:low':['새로운 경험에는 관심을 두되 불확실한 요소를 먼저 줄이며 시도하려는 응답이 보여요.','Your answers favor new experiences while reducing uncertainty before trying them.','新しい経験に関心を持ちつつ、不確実さを減らして試す傾向が回答に見られます。'],
 'high:mid':['새로운 방법을 탐색하면서 불확실성은 상황에 맞춰 조절하려는 응답이 보여요.','Your answers favor exploring new approaches while adjusting uncertainty to the situation.','新しい方法を探りながら、不確実さには状況に応じて対応する傾向が見られます。'],
 'high:high':['새로운 방법에 끌리고 불확실성이 있어도 가치가 보이면 시도하는 쪽에 가까워요.','You lean toward new approaches and may try uncertain opportunities when they seem worthwhile.','新しい方法を好み、不確実でも価値を感じれば試す方向に近い回答です。'],
 'low:low':['익숙한 방식을 다듬고 불확실성을 줄인 뒤 움직이는 쪽을 선호하는 응답이 보여요.','Your answers favor refining familiar methods and reducing uncertainty before acting.','慣れた方法を磨き、不確実さを減らしてから動くことを好む回答です。'],
 'low:mid':['익숙한 방법을 바탕으로 하면서 기회의 불확실성에 따라 접근을 조절하는 편이에요.','You lean on familiar methods while adjusting your approach to an opportunity’s uncertainty.','慣れた方法を土台に、機会の不確実さに応じて対応を調整する方向です。'],
 'low:high':['익숙한 방법을 활용하되 가치가 보이면 불확실한 기회도 검토하는 편이에요.','You favor familiar methods but remain open to uncertain opportunities that seem worthwhile.','慣れた方法を好みつつ、価値を感じる不確実な機会も検討する方向です。'],
 'mid:low':['익숙한 방법과 새 방법을 상황에 맞게 고르되 불확실성은 충분히 확인하려는 응답이 보여요.','You balance familiar and new methods while reviewing uncertainty carefully.','慣れた方法と新しい方法を使い分けつつ、不確実さは慎重に確認する回答です。'],
 'mid:mid':['새로운 경험과 불확실한 선택 모두에서 상황에 따라 균형을 조절하는 경향이 보여요.','Your answers balance novelty and uncertainty according to the situation.','新しい経験と不確実な選択の両方で、状況に合わせバランスを取る傾向が見られます。'],
 'mid:high':['익숙한 방법과 새 시도를 유연하게 오가며 가치가 보이는 기회에는 열려 있어요.','You balance familiar and new approaches and stay open to worthwhile opportunities.','慣れた方法と新しい試みを使い分け、価値を感じる機会には開かれた回答です。']};
const neutralTags={initiative:['상황에 맞는 주도성','Situational initiative','状況に応じた主体性'],cooperation:['유연한 협력','Flexible collaboration','柔軟な協力'],planning:['유연한 준비','Flexible preparation','柔軟な準備'],awareness:['유연한 관찰','Flexible attention','柔軟な観察'],challenge:['경험의 균형','Balanced exploration','経験のバランス'],risk:['선택의 균형','Balanced decisions','選択のバランス']};
const personalBehavior={
 cooperation:{low:['함께하는 일에서도 맡은 부분을 스스로 결정할 여지가 있을 때 편하게 움직이는 쪽에 가까워요.','Even in shared projects, you may feel more comfortable when you can decide how to handle your own part.','共同の作業でも、自分の担当をどう進めるか決められると動きやすい方向に近い回答です。'],mid:['혼자 맡아 진행하는 시간과 서로 의견을 맞추는 시간을 상황에 맞게 섞으려는 응답이 보여요.','Your answers balance time working on your own with time aligning ideas with others.','自分で進める時間と、他の人と意見を合わせる時間を状況に応じて使い分ける回答です。'],high:['여럿이 함께할 때에는 각자의 생각을 맞춰 보며 다음 행동을 정하는 방식이 편할 수 있어요.','When working with others, aligning different ideas before choosing the next step may feel comfortable to you.','複数人で取り組むときは、それぞれの考えを合わせてから次の行動を決めると進めやすい傾向が見られます。']},
 planning:{low:['처음부터 세부 계획을 고정하기보다 직접 해 보면서 다음 순서를 정하는 접근이 편한 쪽으로 보여요.','You may prefer to discover the next step through experience rather than fixing every detail at the start.','最初から細部を固定するより、実際に試しながら次の手順を決める方が進めやすい回答です。'],mid:['준비해 둘 부분과 직접 부딪혀 볼 부분을 구분해 가며 계획을 조절하는 방향에 가까워요.','You lean toward adjusting a plan by separating what needs preparation from what can be explored along the way.','準備しておく部分と、進めながら試す部分を分けて計画を調整する方向に近い回答です。'],high:['막연히 시작하기보다는 진행할 순서와 가능한 변수를 정리해 두면 결정을 내리기 쉬운 편일 수 있어요.','Sorting out a sequence and possible changes in advance may make it easier for you to decide how to proceed.','手順や起こりそうな変化を先に整理しておくと、進め方を決めやすい傾向が見られます。']},
 awareness:{low:['문제가 생겼을 때는 여러 신호를 한꺼번에 좇기보다 지금 다룰 수 있는 과제를 먼저 좁히려는 쪽으로 보여요.','When a problem appears, you lean toward narrowing it to something you can address now rather than following every signal at once.','問題が起きると、多くの情報を同時に追うより、今扱える課題に絞る方向に近い回答です。'],mid:['눈앞의 과제와 주변 상황 중 어디에 주의를 둘지는 그때의 필요에 따라 바꾸는 편일 수 있어요.','You may shift attention between the immediate task and the wider situation as the moment requires.','目の前の課題と周囲の状況のどちらに注意を向けるかは、そのときの必要に合わせて変える傾向が見られます。'],high:['문제가 생기면 눈앞의 답만 찾기보다 주변 반응과 이후에 미칠 영향까지 살펴보려는 경향이 응답에 담겼어요.','Your answers suggest looking beyond an immediate answer to consider surrounding reactions and what may happen next.','問題が起きると、目の前の答えだけでなく周囲の反応やその後の影響も見ようとする傾向が回答に表れています。']}
};
const band=value=>value<=35?'low':value>=65?'high':'mid';
export function buildPersonalAnalysis(answers,lang='ko'){
 validateAnswers(answers);const traits=userTraits(answers),i=({ko:0,en:1,ja:2}[lang]??1),at=HERO_MATCH_QUESTIONS.findIndex(q=>q.id==='opening'),choice=answers[at],leadAt=HERO_MATCH_QUESTIONS.findIndex(q=>q.id==='lead'),leadChoice=answers[leadAt],openingValue=HERO_MATCH_QUESTIONS[at].options[choice].traits.initiative,leadValue=HERO_MATCH_QUESTIONS[leadAt].options[leadChoice].traits.initiative,daily=(openingValue+leadValue)/2;
 const openingCopy=(choice>=2)!==(leadChoice>=2)?['새로운 팀과 함께 준비하는 모임에서 주도하는 정도를 상황에 맞춰 다르게 선택했어요.','You chose different levels of initiative for a new team and a shared plan.','新しいチームと共同の準備では、状況に合わせて主体性の度合いを違えて選びました。'][i]:opening[choice][i];
 const kind=traits.planning>=65&&traits.awareness>=65?'planner':traits.challenge>=65&&daily>=67?'pioneer':traits.cooperation>=65?'partner':traits.cooperation<=35?'independent':'adaptable';
 const salient=[...BEHAVIOR_DIMENSIONS].sort((a,b)=>Math.abs(traits[b]-50)-Math.abs(traits[a]-50)||BEHAVIOR_DIMENSIONS.indexOf(a)-BEHAVIOR_DIMENSIONS.indexOf(b)).slice(0,3);
 return {title:titles[kind][i],sentences:[openingCopy,personalBehavior.cooperation[band(traits.cooperation)][i],personalBehavior.planning[band(traits.planning)][i],personalBehavior.awareness[band(traits.awareness)][i],exploration[band(traits.challenge)+':'+band(traits.risk)][i]],tags:[...salient.map(key=>band(traits[key])==='mid'?neutralTags[key][i]:traitFeatureName(key,traits[key],lang)),band(daily)==='mid'?neutralTags.initiative[i]:traitFeatureName('initiative',daily,lang)],evidence:{behavior:BEHAVIOR_DIMENSIONS.map(key=>({key,value:traits[key],band:band(traits[key])})),daily:{questions:[{questionId:'opening',choice,value:openingValue},{questionId:'lead',choice:leadChoice,value:leadValue}],value:daily}}};
}
