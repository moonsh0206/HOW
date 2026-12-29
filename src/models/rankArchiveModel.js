import {normalizeDailyLight,mergeDailyLight} from './dailyLightModel.js';
import {createHeroModel} from './heroModel.js';
import {RANK_POLICY_ID,rankDay} from './dailyRankModel.js';
import {RECOMMENDATION_POLICY} from '../domain/recommendationPolicy.js';
import {DEFAULT_META_POLICY} from '../domain/metaPolicies.js';
import {statisticsQuery,validateFilters} from './statisticsModel.js';
export const scorePolicyId=()=>[DEFAULT_META_POLICY.version,...Object.values(DEFAULT_META_POLICY.weights),Object.entries(DEFAULT_META_POLICY.roleWeights??{}).map(([role,weights])=>role+'='+Object.values(weights).join(',')).sort().join(';'),DEFAULT_META_POLICY.lowPickRate].join(':');
export const recommendationPolicyId=()=>['damage-s8-a8',DEFAULT_META_POLICY.version,'tank-support',RECOMMENDATION_POLICY.version,RECOMMENDATION_POLICY.sPickRate,RECOMMENDATION_POLICY.conditionalPickRate].join(':');
export const RANK_ROLES=['tank','damage','support'];
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const onlyKeys=(value,allowed)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(key=>allowed.includes(key));
export const rankRoster=heroes=>Object.fromEntries(RANK_ROLES.map(role=>[role,heroes.filter(h=>h.role===role).map(h=>h.key).sort()]));
export function validateRankArchive(raw){
 if(raw?.schemaVersion!==1||!Array.isArray(raw.cohorts))throw Error('Invalid rank archive');
 if(Object.keys(raw).some(k=>!['schemaVersion','generatedAt','cohorts','daily'].includes(k)))throw Error('Unexpected archive field');
 if(raw.daily!==undefined)normalizeDailyLight(raw.daily);
 const seen=new Set();
 for(const row of raw.cohorts){
  if(Object.keys(row).some(k=>!['date','collectedAt','filters','policyId','metaPolicyId','recommendationPolicyId','roster','ranks','patch','statisticsWindow','comparison','cache'].includes(k)))throw Error('Unexpected rank field');
  if(!onlyKeys(row.filters,['platform','gamemode','map','region','division'])||!onlyKeys(row.roster,RANK_ROLES)||!onlyKeys(row.ranks,RANK_ROLES))throw Error('Unexpected nested rank field');
  if(row.comparison&&(!onlyKeys(row.comparison,['date','collectedAt','deltas','commonRanks','previousRanks','basis','patchChanged'])||!onlyKeys(row.comparison.deltas,RANK_ROLES)))throw Error('Unexpected comparison field');
  if(row.comparison?.commonRanks!==undefined&&(!onlyKeys(row.comparison.commonRanks,RANK_ROLES)||!onlyKeys(row.comparison.previousRanks,RANK_ROLES)||row.comparison.basis!=='common-heroes'||typeof row.comparison.patchChanged!=='boolean'))throw Error('Invalid common-hero comparison metadata');
  if(row.cache&&(!Array.isArray(row.cache)||row.cache.some(c=>!onlyKeys(c,['division','collectedAt','ageSeconds']))))throw Error('Unexpected cache field');
  const key=statisticsQuery(validateFilters(row.filters));if(seen.has(key)||row.filters.map!=='all')throw Error('Duplicate/unsupported rank cohort');seen.add(key);
  if(!Number.isFinite(Date.parse(row.collectedAt))||rankDay(row.collectedAt)!==row.date||typeof row.policyId!=='string'||!row.metaPolicyId||!row.recommendationPolicyId)throw Error('Invalid rank metadata');
  const keys=RANK_ROLES.flatMap(role=>row.roster?.[role]??[]);if(!keys.length||new Set(keys).size!==keys.length||keys.some(k=>typeof k!=='string'||!/^[-a-z0-9]+$/.test(k)))throw Error('Invalid rank roster');
  for(const role of RANK_ROLES){const expected=row.roster[role],rank=row.ranks?.[role];if(!Array.isArray(expected)||!expected.length||rank!==null&&(!Array.isArray(rank)||new Set(rank).size!==rank.length||rank.some(key=>!expected.includes(key))))throw Error('Invalid role ranks');
   if(row.comparison){const d=row.comparison.deltas?.[role];if(d!==null){
    const common=row.comparison.commonRanks?.[role]??rank,prior=row.comparison.previousRanks?.[role];
    if(!rank||!Array.isArray(common)||new Set(common).size!==common.length||common.some(k=>!rank.includes(k))||!d||!same(Object.keys(d).sort(),[...common].sort())||Object.values(d).some(v=>!Number.isInteger(v)||Math.abs(v)>=common.length))throw Error('Invalid rank delta');
    if(prior&&(!Array.isArray(prior)||!same([...prior].sort(),[...common].sort())||prior.some((key,i)=>d[key]!==i-common.indexOf(key))))throw Error('Invalid previous rank positions (common heroes)');
    const previousPositions=common.map((key,i)=>i+1+d[key]).sort((a,b)=>a-b);if(!same(previousPositions,common.map((_,i)=>i+1)))throw Error('Invalid previous rank positions');
   }}
  }
  if(row.comparison&&(row.comparison.date>=row.date||Date.parse(row.collectedAt)-Date.parse(row.comparison.collectedAt)>30*86400000||!Number.isFinite(Date.parse(row.comparison.collectedAt))||rankDay(row.comparison.collectedAt)!==row.comparison.date))throw Error('Invalid previous rank day');
 }
 return raw;
}
export function buildRankFrame({heroes,current,previous}){
 const filters=validateFilters(current.filters);if(filters.map!=='all'||current.stale||current.error||!Number.isFinite(Date.parse(current.fetchedAt)))throw Error('Unusable rank observation');
 if(current.records.length!==heroes.length||new Set(current.records.map(r=>r.hero)).size!==heroes.length||heroes.some(h=>!current.records.some(r=>r.hero===h.key)))throw Error('Incomplete hero cohort');
 const model=createHeroModel();Object.assign(model.state,{heroes,statistics:current,statsFilters:filters});
 const ranks={};for(const role of RANK_ROLES){model.state.role=role;const rows=model.sortedHeroes().filter(h=>h.tier&&h.metaScore!=null);ranks[role]=rows.length?rows.map(h=>h.key):null;}
 const row={date:rankDay(current.fetchedAt),collectedAt:current.fetchedAt,filters,policyId:RANK_POLICY_ID,metaPolicyId:scorePolicyId(),recommendationPolicyId:recommendationPolicyId(),roster:rankRoster(heroes),ranks,patch:current.patch??null,statisticsWindow:current.statisticsWindow??'unverified-patch-window',comparison:null};
 if(previous&&previous.date<row.date&&Date.parse(row.collectedAt)-Date.parse(previous.collectedAt)<=30*86400000&&statisticsQuery(previous.filters)===statisticsQuery(filters)&&['policyId','metaPolicyId','recommendationPolicyId','statisticsWindow'].every(k=>same(row[k],previous[k]))){
  const commonRanks={},previousRanks={},deltas={};
  for(const role of RANK_ROLES){const a=ranks[role],b=previous.ranks[role];if(!a||!b){commonRanks[role]=null;previousRanks[role]=null;deltas[role]=null;continue;}
   const common=a.filter(k=>b.includes(k));commonRanks[role]=common;previousRanks[role]=b.filter(k=>common.includes(k));deltas[role]=common.length?Object.fromEntries(common.map((key,i)=>[key,previousRanks[role].indexOf(key)-i])):null;
  }
  row.comparison={date:previous.date,collectedAt:previous.collectedAt,deltas,commonRanks,previousRanks,basis:'common-heroes',patchChanged:row.patch!==previous.patch};
 }
 // Cache ages are observations, never source aggregation timestamps.
 row.cache=(current.components??[current]).map(c=>({division:c.filters.division,collectedAt:c.fetchedAt,ageSeconds:c.providerAgeSeconds??null}));
 return row;
}
const observedRows=(heroes,sorted)=>sorted.filter(h=>h.officialSource!==true||heroes.some(api=>api.key===h.key));
export function rankChangeDiagnostic({archive,heroes,filters,role,sorted,now=new Date().toISOString()}){
 sorted=observedRows(heroes,sorted);
 if(!RANK_ROLES.includes(role))return 'role-all';
 if(!archive)return 'archive-unavailable';
 const row=archive.cohorts.find(r=>statisticsQuery(r.filters)===statisticsQuery(filters));
 if(!row)return archive.cohorts.length?'cohort-unavailable':'archive-empty';
 if(row.date!==rankDay(now))return 'reporting-day-mismatch';
 if(Date.parse(row.collectedAt)>Date.parse(now))return 'future-observation';
 if(row.policyId!==RANK_POLICY_ID||row.metaPolicyId!==scorePolicyId()||row.recommendationPolicyId!==recommendationPolicyId())return 'policy-mismatch';
 if(!same(row.roster[role],rankRoster(heroes)[role]))return 'roster-mismatch';
 if(!row.comparison)return 'no-consecutive-baseline';
 if(!row.comparison.deltas[role])return 'incomplete-role-baseline';
 const classified=sorted.filter(h=>h.tier&&h.metaScore!=null);if(!classified.length)return 'unclassified-role';
 if(!same(classified.map(h=>h.key).sort(),[...row.ranks[role]].sort()))return 'live-roster-mismatch';
 if(!same(sorted.map(h=>h.key),row.ranks[role]))return 'ready-stored-order';
 return 'ready';
}
export function storedRankChanges(input){
 if(!['ready','ready-stored-order'].includes(rankChangeDiagnostic(input)))return new Map();
 const {archive,filters,role}=input,sorted=observedRows(input.heroes,input.sorted);
 const row=archive.cohorts.find(r=>statisticsQuery(r.filters)===statisticsQuery(filters));
 return new Map(sorted.flatMap((h,i)=>{const delta=row.comparison.deltas[role][h.key];if(!Number.isInteger(delta))return [];const common=row.comparison.commonRanks?.[role]??row.ranks[role],currentRank=common.indexOf(h.key)+1;return [[h.key,{delta,currentRank,previousRank:currentRank+delta,actualCurrentRank:row.ranks[role].indexOf(h.key)+1,liveRank:i+1,basis:'daily-observation',commonHeroes:common.length!==row.roster[role].length,patchChanged:row.comparison.patchChanged===true,currentAt:row.collectedAt,previousAt:row.comparison.collectedAt}]];}));
}

// The mixed list keeps its overall HOW order; each movement is still measured
// against the hero's own role on the two stored reporting days.
export function rankSelectionDiagnostic(input){
 if(input.role!=='all')return rankChangeDiagnostic(input);
 const statuses=RANK_ROLES.map(role=>rankChangeDiagnostic({...input,role,sorted:input.sorted.filter(h=>h.role===role)}));
 return statuses.every(status=>['ready','ready-stored-order'].includes(status))?(statuses.includes('ready-stored-order')?'ready-stored-order':'ready'):statuses.find(status=>!['ready','ready-stored-order'].includes(status));
}
export function storedSelectionRankChanges(input){
 if(input.role!=='all')return storedRankChanges(input);
 if(!['ready','ready-stored-order'].includes(rankSelectionDiagnostic(input)))return new Map();
 return new Map(RANK_ROLES.flatMap(role=>[...storedRankChanges({...input,role,sorted:input.sorted.filter(h=>h.role===role)})]));
}

// Restore latest per cohort without losing an unpublished durable daily baseline.
export function mergeRankArchives(a,b){
 validateRankArchive(a);validateRankArchive(b);const cohorts=new Map(a.cohorts.map(r=>[statisticsQuery(r.filters),r]));
 for(const row of b.cohorts){const key=statisticsQuery(row.filters),old=cohorts.get(key);if(!old||row.collectedAt>old.collectedAt)cohorts.set(key,row);else if(row.collectedAt===old.collectedAt&&JSON.stringify(row)!==JSON.stringify(old))throw Error('Rank observation conflict');}
 return validateRankArchive({schemaVersion:1,generatedAt:[a.generatedAt,b.generatedAt].filter(Boolean).sort().at(-1)??null,cohorts:[...cohorts.values()],...(a.daily||b.daily?{daily:mergeDailyLight(a.daily,b.daily)}:{})});
}
