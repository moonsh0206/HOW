import {createHeroModel} from './heroModel.js';
import {statisticsQuery} from './statisticsModel.js';
import {DEFAULT_META_POLICY} from '../domain/metaPolicies.js';

// Bump whenever scoring, eligibility, roster classification or tie policy changes.
export const LEGACY_RANK_POLICY_ID = 'meta-v2-65-25-10__recommendation-v2.1__ties-name-key-v1';
export const RANK_POLICY_ID = 'meta-v2.2-damage-55-35-10-s8-a8__tank-support-v2.1__ties-name-key-v1';
export function rankDay(time) {
  // A reporting day starts at 10:00 KST (01:00 UTC), not at midnight.
  return new Date(Date.parse(time)-3600000).toISOString().slice(0,10);
}
export function dailyRankChanges({snapshots,heroes,filters,role,now=new Date().toISOString()}) {
  const empty=new Map();
  if(!['tank','damage','support'].includes(role))return empty;
  const today=rankDay(now),yesterday=rankDay(new Date(Date.parse(now)-86400000).toISOString());
  const matching=snapshots.filter(s=>s.rankPolicyId===RANK_POLICY_ID&&statisticsQuery(s.filters)===statisticsQuery(filters)&&Date.parse(s.collectedAt)<=Date.parse(now));
  // First successful observation after the daily cutoff; never replace it with a later peak.
  const choose=day=>matching.filter(s=>rankDay(s.collectedAt)===day).sort((a,b)=>Date.parse(a.collectedAt)-Date.parse(b.collectedAt))[0];
  const current=choose(today),previous=choose(yesterday)??matching.filter(s=>rankDay(s.collectedAt)<today&&Date.parse(now)-Date.parse(s.collectedAt)<=30*86400000).sort((a,b)=>Date.parse(b.collectedAt)-Date.parse(a.collectedAt))[0];
  if(!current||!previous||current.statisticsWindow!==previous.statisticsWindow)return empty;
  const rank=s=>{const model=createHeroModel([],{metaPolicy:DEFAULT_META_POLICY});Object.assign(model.state,{heroes,statistics:{filters,records:s.records},statsFilters:filters,role});return model.sortedHeroes();};
  const a=rank(current).filter(h=>h.tier&&h.metaScore!=null&&current.rankRoster?.[h.key]===role),b=rank(previous).filter(h=>h.tier&&h.metaScore!=null&&previous.rankRoster?.[h.key]===role);
  const common=a.filter(h=>b.some(old=>old.key===h.key)),before=b.filter(h=>common.some(c=>c.key===h.key));
  return new Map(common.map((hero,index)=>[hero.key,{delta:before.findIndex(h=>h.key===hero.key)-index,currentRank:index+1,previousRank:before.findIndex(h=>h.key===hero.key)+1,currentAt:current.collectedAt,previousAt:previous.collectedAt,commonHeroes:common.length!==a.length,patchChanged:current.patch!==previous.patch,policy:DEFAULT_META_POLICY.version}]));

}
