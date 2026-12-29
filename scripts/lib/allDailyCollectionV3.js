import {metricIdentity,observationHash} from '../../src/services/statisticsAudit.js';
import {DIVISIONS,REGIONS,RANK_ORDER,divisionMembers,statisticsQuery,DEFAULT_FILTERS} from '../../src/models/statisticsModel.js';
import {appendDailyLight,emptyDailyLight,expandDailyLight,rosterId} from '../../src/models/dailyLightModel.js';
import {combineDivisionStatistics} from '../../src/models/compositeStatisticsModel.js';
import {derivedProvenance,OBSERVATION_TOLERANCE_MS} from '../../src/models/statisticsProvenance.js';
import {buildRankFrame,validateRankArchive,rankRoster,scorePolicyId,recommendationPolicyId} from '../../src/models/rankArchiveModel.js';
import {RANK_POLICY_ID,rankDay} from '../../src/models/dailyRankModel.js';
export const DAILY_ORIGINAL_DIVISIONS=Object.freeze(Object.keys(DIVISIONS));
export const DAILY_ALL_DIVISIONS=Object.freeze([...DAILY_ORIGINAL_DIVISIONS,...RANK_ORDER.slice(0,-1).map(d=>d+'_plus')]);
export async function collectAllDailyV3({service,heroes,previous,filters=DEFAULT_FILTERS,now=Date.now,attempts=[],saveAttempts=async()=>{},saveArchive=async()=>{}}){
 validateRankArchive(previous);const at=now(),reportDay=rankDay(new Date(at).toISOString()),roster=rankRoster(heroes),rid=rosterId(roster);
 const base={...filters,division:'all'};if(!Object.hasOwn(REGIONS,base.region)||base.platform!=='pc'||base.gamemode!=='competitive'||base.map!=='all')throw Error('Daily wide collection requires a supported region, PC competitive and all maps');
 let light=previous.daily??emptyDailyLight();const cohorts=new Map(previous.cohorts.map(r=>[statisticsQuery(r.filters),r])),originals=new Map(),failures=[];let requests=0,updated=0,observations=0;
 const rows=light.frames.filter(f=>f.rosterId===rid&&rankDay(f.collectedAt)===reportDay&&statisticsQuery({...f.filters,division:'all'})===statisticsQuery(base)&&DAILY_ORIGINAL_DIVISIONS.includes(f.filters.division)&&f.rates.every(r=>r.length===3));
 const wideRows=rows.filter(f=>['all','bronze','silver','gold','platinum','emerald'].includes(f.filters.division));
 // A one-time scope expansion starts a coherent nine-original batch. Do not blend
 // an earlier narrow batch with six newly fetched grades several hours later.
 const anchor=wideRows.length?Math.min(...wideRows.map(f=>Date.parse(f.collectedAt))):Infinity;
 const ready=row=>row?.date===reportDay&&row.policyId===RANK_POLICY_ID&&row.metaPolicyId===scorePolicyId()&&row.recommendationPolicyId===recommendationPolicyId()&&JSON.stringify(row.roster)===JSON.stringify(roster);
 async function preserve(current){
  const previousFrame=light.frames.filter(f=>statisticsQuery(f.filters)===statisticsQuery(current.filters)&&Date.parse(f.collectedAt)<Date.parse(current.fetchedAt)).at(-1);
  if(current.collection&&previousFrame){const old=previousFrame.components[0]?.collection;current={...current,collection:{...current.collection,sameRecordsAsPrevious:await observationHash(metricIdentity(expandDailyLight(previousFrame).records))===current.collection.recordsHash,sameResponseAsPrevious:old?.responseHash?old.responseHash===current.collection.responseHash:null,comparedObservationId:previousFrame.id}};}
  const existed=light.frames.some(f=>f.id===statisticsQuery(current.filters)+'|'+current.fetchedAt);light=appendDailyLight(light,current,heroes,{now:now()});observations+=Number(!existed);
  const key=statisticsQuery(current.filters),old=cohorts.get(key);
  // Daily positions retain the first valid classified observation of this reporting day.
  if(!ready(old)) {cohorts.set(key,buildRankFrame({heroes,current,previous:old}));updated++;}
  if(!existed||!ready(old))await saveArchive({schemaVersion:1,generatedAt:new Date(now()).toISOString(),cohorts:[...cohorts.values()],daily:light});
 }
 const cooldown=Math.max(-Infinity,...attempts.filter(a=>a.kind?.startsWith('daily-wide')&&a.region===base.region).map(a=>Date.parse(a.retryAt)).filter(Number.isFinite));
 let blockedUntil=cooldown>at?cooldown:null;
 for(const division of DAILY_ORIGINAL_DIVISIONS){
  const scoped={...base,division},prior=rows.filter(f=>f.filters.division===division&&Date.parse(f.collectedAt)>=anchor-OBSERVATION_TOLERANCE_MS).sort((a,b)=>b.collectedAt.localeCompare(a.collectedAt))[0];
  try{
   let current;
   if(prior){current={...expandDailyLight(prior),components:undefined,providerAgeSeconds:prior.components[0]?.cacheAgeSeconds??null};}
   else{
    if(blockedUntil)throw Object.assign(Error('Provider Retry-After cooldown'),{retryAt:blockedUntil});
    requests++;current=await service.getStatistics(scoped);
   }
   if(statisticsQuery(current.filters)!==statisticsQuery(scoped)||rankDay(current.fetchedAt)!==reportDay)throw Error('Original outside requested reporting cohort');
   await preserve(current);originals.set(division,current);
  }catch(error){failures.push({division,error:error.message,...(Number.isFinite(error.retryAt)?{retryAt:new Date(error.retryAt).toISOString()}:{})});
   if(/\b(?:429|503)\b/i.test(error.message)&&Number.isFinite(error.retryAt)){blockedUntil=error.retryAt;attempts.push({kind:'daily-wide',region:base.region,at:new Date(now()).toISOString(),retryAt:new Date(blockedUntil).toISOString(),targetPatch:'daily-wide:'+reportDay});await saveAttempts(attempts);}
  }
 }
 // Recover only missing composite dependencies. Existing first daily ranks stay immutable.
 const composites=DAILY_ALL_DIVISIONS.filter(d=>d.endsWith('_plus'));
 const stored=d=>light.frames.some(f=>f.rosterId===rid&&rankDay(f.collectedAt)===reportDay&&statisticsQuery(f.filters)===statisticsQuery({...base,division:d})&&f.rates.every(r=>r.length===3));
 const repairMembers=new Set(composites.filter(d=>!stored(d)).flatMap(divisionMembers));
 const incompatible=[...repairMembers].some(d=>{const c=originals.get(d);return c&&now()-Date.parse(c.fetchedAt)>OBSERVATION_TOLERANCE_MS;});
 const repairKey=`daily-wide-repair:${base.region}:${reportDay}`;
 if(incompatible&&!blockedUntil&&attempts.filter(a=>a.kind==='daily-wide-repair'&&a.region===base.region&&a.targetPatch===repairKey).length<2){
  const entry={kind:'daily-wide-repair',region:base.region,targetPatch:repairKey,at:new Date(now()).toISOString(),divisions:[],status:'started'};attempts.push(entry);await saveAttempts(attempts);
  for(const division of repairMembers){
   const prior=originals.get(division);if(prior&&now()-Date.parse(prior.fetchedAt)<=OBSERVATION_TOLERANCE_MS)continue;
   if(blockedUntil)break;
   try{requests++;entry.divisions.push(division);const fresh=await service.getStatistics({...base,division});
    if(statisticsQuery(fresh.filters)!==statisticsQuery({...base,division})||rankDay(fresh.fetchedAt)!==reportDay)throw Error('Repair outside requested reporting cohort');
    await preserve(fresh);originals.set(division,fresh);
   }catch(error){failures.push({division,error:'Repair: '+error.message});if(/\b(?:429|503)\b/i.test(error.message)&&Number.isFinite(error.retryAt)){blockedUntil=error.retryAt;attempts.push({kind:'daily-wide',region:base.region,at:new Date(now()).toISOString(),retryAt:new Date(blockedUntil).toISOString(),targetPatch:'daily-wide:'+reportDay});}}
  }
  entry.status='finished';await saveAttempts(attempts);
 }
 let current;
 for(const division of DAILY_ALL_DIVISIONS.filter(d=>d.endsWith('_plus'))){
  const members=divisionMembers(division),components=members.map(d=>originals.get(d));
  if(components.some(c=>!c)){failures.push({division,error:'Missing original members'});continue;}
  const times=components.map(c=>Date.parse(c.fetchedAt));
  if(Math.max(...times)-Math.min(...times)>OBSERVATION_TOLERANCE_MS||new Set(components.map(c=>c.patch??null)).size!==1||new Set(components.map(c=>c.statisticsWindow??'unverified-patch-window')).size!==1){failures.push({division,error:'Incompatible original observation batch'});continue;}
  const scoped={...base,division},derived={filters:scoped,provenance:derivedProvenance(scoped),components,records:combineDivisionStatistics(scoped,components),fetchedAt:new Date(Math.max(...times)).toISOString(),observationStart:new Date(Math.min(...times)).toISOString(),source:'OverFast API · HOW 등급 균등 평균',patch:components[0].patch??null,patchVerification:null,statisticsWindow:components[0].statisticsWindow??'unverified-patch-window'};
  try{await preserve(derived);if(division===filters.division)current=derived;}catch(error){failures.push({division,error:error.message});}
 }
 const archive=validateRankArchive({schemaVersion:1,generatedAt:updated||observations?new Date(now()).toISOString():previous.generatedAt,cohorts:[...cohorts.values()],daily:light});
 const missing=DAILY_ALL_DIVISIONS.filter(d=>!stored(d));
 const priorState=attempts.findLast(a=>a.kind==='daily-wide-state'&&a.region===base.region);
 attempts.push({kind:'daily-wide-state',region:base.region,at:new Date(now()).toISOString(),targetPatch:'daily-wide-state:'+reportDay,reportDay,status:missing.length?'partial':'complete',missing,requests,lastCompleteAt:missing.length?priorState?.lastCompleteAt??null:priorState?.reportDay===reportDay&&priorState.status==='complete'?priorState.lastCompleteAt:new Date(now()).toISOString()});await saveAttempts(attempts);
 return {archive,complete:missing.length===0,missing,updated,observations,requests,current,failures,failedAll:originals.size===0,reason:missing.length?'partial':updated||observations?'collected':'daily-already-preserved'};
}
