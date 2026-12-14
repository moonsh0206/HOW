import {hotHeroes,INSIGHT_POLICY} from './insights.js';
import {percentile} from './meta.js';
export const HOT_V3_POLICY=Object.freeze({version:'hot-v3-balanced-60-40-eps10',minPickRate:1,minChange:.1,winWeight:.6,pickReference:1,winReference:.5,maxHeroes:3});
export function hotTrend(heroes,current,previous,policy=HOT_V3_POLICY){
 const result=hotHeroes(heroes,current,previous,{...INSIGHT_POLICY,minPickRate:policy.minPickRate,hotPickDelta:policy.minChange,hotWinDelta:policy.minChange,maxHotHeroes:Number.MAX_SAFE_INTEGER});
 if(!result.available)return {...result,version:policy.version,status:'unavailable',candidates:[]};
 const candidates=result.heroes.map(hero=>{const stage=hero.pickDelta+1e-9>=1&&hero.winDelta+1e-9>=.5?'A':hero.pickDelta+1e-9>=.3&&hero.winDelta+1e-9>=.2?'B':'C',win=hero.winDelta/(hero.winDelta+policy.winReference),pick=hero.pickDelta/(hero.pickDelta+policy.pickReference);return {...hero,trendStage:stage,hotScore:100*win**policy.winWeight*pick**(1-policy.winWeight)};});
 const winDeltas=candidates.map(h=>h.winDelta),pickDeltas=candidates.map(h=>h.pickDelta);
 for(const h of candidates){h.percentileScore=policy.winWeight*percentile(h.winDelta,winDeltas)+(1-policy.winWeight)*percentile(h.pickDelta,pickDeltas);h.normalizedScore=100*(policy.winWeight*h.winDelta/(h.winDelta+policy.winReference)+(1-policy.winWeight)*h.pickDelta/(h.pickDelta+policy.pickReference));}
 candidates.sort((a,b)=>a.trendStage.localeCompare(b.trendStage)||b.hotScore-a.hotScore||b.winDelta-a.winDelta||b.pickDelta-a.pickDelta||a.key.localeCompare(b.key,'en'));
 return {...result,version:policy.version,status:result.usableHeroes===0?'quality-unavailable':candidates.length?'ready':'no-joint-rise',candidates,heroes:candidates.slice(0,policy.maxHeroes)};
}
