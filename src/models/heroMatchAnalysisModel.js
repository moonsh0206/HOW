import {traitSentence,traitFeatureName} from '../data/heroMatchNarratives.js';
﻿import {PLAY_DIMENSIONS,BEHAVIOR_DIMENSIONS} from '../data/heroMatchQuestions.js';
// Presentation only. These neutral preference descriptions never affect matching.
const preferences={
 aggression:[['차분하게 기회를 기다리기','먼저 압박하며 기회 만들기'],['waiting for an opening','creating openings through pressure'],['落ち着いて機会を待つ','圧力をかけて機会を作る']],
 initiative:[['흐름을 살피고 합류하기','먼저 방향을 제안하기'],['joining after reading the situation','proposing a direction first'],['流れを見て合流する','先に方向を提案する']],
 mobility:[['안정적인 위치 유지하기','위치를 바꾸며 선택지 찾기'],['holding a stable position','finding options by repositioning'],['安定した位置を保つ','位置を変えて選択肢を探す']],
 range:[['가까이서 직접 대응하기','거리를 두고 전체 흐름 보기'],['responding at close range','keeping distance and a wider view'],['近くで直接対応する','距離を取り全体を見る']],
 precision:[['넓은 흐름에 집중하기','세밀한 조작에 집중하기'],['focusing on the broader flow','focusing on precise execution'],['大きな流れに集中する','細かな操作に集中する']],
 support:[['자신의 목표에 집중하기','아군을 보조하며 기여하기'],['focusing on your own objective','contributing through ally support'],['自分の目標に集中する','味方の支援で貢献する']],
 cooperation:[['독립적으로 맡은 일 해내기','서로 조율하며 함께하기'],['working independently on your part','coordinating closely with others'],['自分の役割を独立して進める','互いに調整して協力する']],
 planning:[['상황에 맞춰 유연하게 결정하기','미리 순서를 정하고 준비하기'],['deciding flexibly as things unfold','preparing a sequence in advance'],['状況に合わせ柔軟に決める','手順を決めて準備する']],
 awareness:[['눈앞의 과제에 집중하기','주변 변화를 함께 살피기'],['concentrating on the immediate task','noticing changes around you'],['目の前の課題に集中する','周囲の変化にも目を配る']],
 challenge:[['익숙한 방법을 다듬기','새로운 방법을 시도하기'],['refining familiar methods','trying unfamiliar approaches'],['慣れた方法を磨く','新しい方法を試す']],
 risk:[['불확실성을 줄인 뒤 결정하기','불확실해도 기회를 선택하기'],['reducing uncertainty before deciding','taking an opportunity despite uncertainty'],['不確実性を減らして決める','不確実でも機会を選ぶ']]
};
const index=lang=>({ko:0,en:1,ja:2}[lang]??1);
export function traitPreference(key,value,lang='ko'){
 const i=index(lang);if(value>35&&value<65)return ['상황에 따라 두 방식을 조절하기','balancing both approaches to suit the situation','状況に合わせて両方を使い分ける'][i];
 return preferences[key][i][value>=65?1:0];
}
export function buildHeroMatchAnalysis(traits,hero,lang='ko'){
 const i=index(lang),keys=[...PLAY_DIMENSIONS,...BEHAVIOR_DIMENSIONS],distance=k=>Math.abs(traits[k]-hero.traits[k]);
 const ordered=ks=>[...ks].sort((a,b)=>distance(a)-distance(b)||Math.abs(traits[b]-50)-Math.abs(traits[a]-50)||keys.indexOf(a)-keys.indexOf(b));
 const play=ordered(PLAY_DIMENSIONS)[0],behavior=ordered(BEHAVIOR_DIMENSIONS)[0],matching=[play,behavior,...ordered(keys).filter(k=>k!==play&&k!==behavior)].slice(0,3);
 const basis=hero.basis[lang]??hero.basis.en;
 const reasons=[traitSentence(play,traits[play],lang),traitSentence(behavior,traits[behavior],lang),[`이 영웅의 ${basis} 운용 방식과 응답의 공통점을 바탕으로 추천했습니다.`,`Your answers share preferences with this hero’s play profile: ${basis}.`,`このヒーローは${basis}を重視します。回答と運用傾向の共通点をもとにおすすめしています。`][i]];
 const profileKeys=ks=>[...ks].sort((a,b)=>Math.abs(hero.traits[b]-50)-Math.abs(hero.traits[a]-50)||keys.indexOf(a)-keys.indexOf(b));
 const type=['challenge','planning','cooperation',profileKeys(PLAY_DIMENSIONS)[0]].map(key=>traitSentence(key,hero.traits[key],lang));
 const strengths=[...keys].sort((a,b)=>Math.abs(traits[b]-50)-Math.abs(traits[a]-50)||keys.indexOf(a)-keys.indexOf(b)).slice(0,3).map(key=>({key,value:traits[key],text:traitSentence(key,traits[key],lang),title:traitFeatureName(key,traits[key],lang)}));
 return {reasons,type,strengths,matching:matching.map(key=>({key,user:traits[key],hero:hero.traits[key],distance:distance(key)})),play:traitSentence(play,traits[play],lang),collaboration:traitSentence('cooperation',traits.cooperation,lang)};
}


export {buildPersonalAnalysis} from './heroMatchPersonalityModel.js';
