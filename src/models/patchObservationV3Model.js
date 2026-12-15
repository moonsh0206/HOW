import {statisticsQuery} from './statisticsModel.js';
import {validatedProvenance} from './statisticsProvenance.js';
import {rateStatus,statisticsNeedsReview} from './statisticsQuality.js';
export const PATCH_OBSERVATION_V3=Object.freeze({version:'patch-observations-v3',days:[1,7,14]});
const time=v=>Date.parse(v),DAY=86400000;
export function officialPatchEvents(archive,catalog){
 const rows=new Map();for(const p of [...(archive.patches??[]),...(archive.announcements??[])])rows.set(p.patchId,p);
 // V2 official records may contain a newly announced patch before any legacy hero changes exist.
 for(const p of archive.officialRecords??[]){const previous=rows.get(p.patchId),source=p.sources?.find(s=>/^https:\/\/overwatch\.blizzard\.com\//.test(s.sourceUrl??''));if(source)rows.set(p.patchId,{...previous,patchId:p.patchId,publishedDate:p.publishedDate,type:previous?.type??'adjustment',sourceUrl:source.sourceUrl});}
 return [...rows.values()].map(p=>{const c=catalog.find(c=>(c.officialId??c.id)===p.patchId);return {id:p.patchId,publishedDate:p.publishedDate,type:p.type,sourceUrl:p.sourceUrl,effectiveAt:c?.effectiveAt??null,effectiveVerified:c?.deploymentVerification?.status==='verified'&&typeof c.deploymentVerification.evidence==='string'&&c.deploymentVerification.evidence.trim().length>0&&/^https:\/\/overwatch\.blizzard\.com\//.test(c.deploymentVerification.sourceUrl??'')&&Number.isFinite(Date.parse(c.effectiveAt)),deploymentSource:c?.deploymentVerification?.sourceUrl??null};}).sort((a,b)=>a.publishedDate.localeCompare(b.publishedDate));
}
export function patchObservationDecision({patch,events=[],observations=[],now=Date.now()}){
 if(!patch?.effectiveVerified||!Number.isFinite(time(patch.effectiveAt)))return {collect:false,reason:'effective-time-unverified'};
 if(now<time(patch.effectiveAt))return {collect:false,reason:'before-effective-time'};
 if(events.some(e=>e.id!==patch.id&&e.effectiveVerified&&time(e.effectiveAt)>time(patch.effectiveAt)&&time(e.effectiveAt)<=now))return {collect:false,reason:'superseded-by-patch'};
 if(events.some(e=>e.id!==patch.id&&!e.effectiveVerified&&e.publishedDate>patch.publishedDate&&e.publishedDate<=new Date(now).toISOString().slice(0,10)))return {collect:false,reason:'newer-patch-effective-time-unverified'};
 const elapsed=(now-time(patch.effectiveAt))/DAY,target=PATCH_OBSERVATION_V3.days.find(d=>elapsed>=d&&elapsed<d+1);
 if(target===undefined)return {collect:false,reason:'no-current-milestone'};
 const milestone='D+'+target;if(observations.some(o=>o.targetPatch===patch.id&&o.milestone===milestone))return {collect:false,reason:'milestone-already-preserved'};
 return {collect:true,reason:'verified-deployment-milestone',targetPatch:patch.id,milestone,effectiveAt:patch.effectiveAt,effectiveVerified:true,statisticsWindowStatus:'unverified',possibleOverlap:events.some(e=>e.id!==patch.id&&!e.effectiveVerified&&e.publishedDate>patch.publishedDate)};
}
export function comparePatchObservations(a,b,{events=[],patch}={}){
 if(!a||!b)return {available:false,reason:'missing-observation',changes:[]};
 let x=validatedProvenance(a),y=validatedProvenance(b);if(!x||!y||statisticsQuery(a.filters)!==statisticsQuery(b.filters)||x.kind!==y.kind||x.version!==y.version||JSON.stringify(x.members)!==JSON.stringify(y.members)||time(a.collectedAt)>=time(b.collectedAt))return {available:false,reason:'incompatible-observations',changes:[]};
 if((a.statisticsWindow??'unverified-patch-window')!==(b.statisticsWindow??'unverified-patch-window'))return {available:false,reason:'incompatible-source-window',changes:[]};
 if(events.some(e=>e.id!==patch?.id&&e.effectiveVerified&&time(e.effectiveAt)>time(a.collectedAt)&&time(e.effectiveAt)<=time(b.collectedAt)))return {available:false,reason:'overlapping-patch',changes:[]};
 const before=new Map(a.records.map(r=>[r.hero,r]));if(before.size!==b.records.length||b.records.some(r=>!before.has(r.hero)))return {available:false,reason:'roster-mismatch',changes:[]};
 const changes=b.records.flatMap(r=>{const old=before.get(r.hero);if(statisticsNeedsReview(r)||statisticsNeedsReview(old))return [];return ['winRate','pickRate','banRate'].flatMap(metric=>rateStatus(r,metric)==='available'&&rateStatus(old,metric)==='available'?[{hero:r.hero,metric,before:old[metric],after:r[metric],delta:r[metric]-old[metric],unit:'%p'}]:[]);});
 return {available:true,reason:'descriptive-observations-only',effectVerified:false,warning:'source-aggregation-window-unverified',previousAt:a.collectedAt,currentAt:b.collectedAt,changes};
}
export function buildPatchObservationGroups({snapshots,events,filters}){
 const compatible=s=>{try{return statisticsQuery(s.filters)===statisticsQuery(filters)&&!!validatedProvenance(s);}catch{return false;}};
 const observations=snapshots.filter(compatible).sort((a,b)=>time(a.collectedAt)-time(b.collectedAt));
 return events.map(patch=>{const baseline=patch.effectiveVerified?observations.filter(s=>time(s.collectedAt)<time(patch.effectiveAt)).at(-1)??null:null,stages={before:baseline};for(const day of PATCH_OBSERVATION_V3.days)stages['D+'+day]=observations.find(s=>s.observationPlan?.targetPatch===patch.id&&s.observationPlan.milestone==='D+'+day&&time(s.collectedAt)>=time(patch.effectiveAt)+day*DAY&&time(s.collectedAt)<time(patch.effectiveAt)+(day+1)*DAY)??null;
  return {patch,baselineAgeDays:baseline?(time(patch.effectiveAt)-time(baseline.collectedAt))/DAY:null,stages,comparisons:[['before','D+1'],['D+1','D+7'],['D+7','D+14'],['before','D+14']].map(([from,to])=>({from,to,...comparePatchObservations(stages[from],stages[to],{events,patch})}))};});
}
