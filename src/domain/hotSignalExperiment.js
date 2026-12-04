import {hotHeroes,INSIGHT_POLICY} from './insights.js';
import {rateStatus,statisticsNeedsReview} from '../models/statisticsQuality.js';
// Offline comparison only: production HOT still uses hot-v2's joint threshold.
export function analyzeHotSignals(heroes,current,previous,policy=INSIGHT_POLICY){
 const gate=hotHeroes(heroes,current,previous,policy);if(!gate.available)return {...gate,pickSurge:[],winRise:[],jointRise:[]};
 const before=new Map(previous.records.map(r=>[r.hero,r]));
 const rows=heroes.flatMap(hero=>{const old=before.get(hero.key),now=hero.statistics;if(statisticsNeedsReview(old)||statisticsNeedsReview(now)||['winRate','pickRate'].some(f=>rateStatus(old,f)!=='available'||rateStatus(now,f)!=='available')||now.pickRate<policy.minPickRate)return [];
  return [{key:hero.key,pickRate:now.pickRate,winRate:now.winRate,pickDelta:now.pickRate-old.pickRate,winDelta:now.winRate-old.winRate}];});
 const pick=rows.filter(r=>r.pickDelta+1e-9>=policy.hotPickDelta).sort((a,b)=>b.pickDelta-a.pickDelta||b.winDelta-a.winDelta||a.key.localeCompare(b.key));
 const win=rows.filter(r=>r.winDelta+1e-9>=policy.hotWinDelta).sort((a,b)=>b.winDelta-a.winDelta||b.pickDelta-a.pickDelta||a.key.localeCompare(b.key));
 return {available:true,previousAt:gate.previousAt,currentAt:gate.currentAt,pickSurge:pick.slice(0,policy.maxHotHeroes),winRise:win.slice(0,policy.maxHotHeroes),jointRise:pick.filter(r=>r.winDelta+1e-9>=policy.hotWinDelta).slice(0,policy.maxHotHeroes),rows};
}
