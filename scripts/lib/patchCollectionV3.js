import {readGraphBundle} from './graphArchive.js';
import {collectDivisionBatch,assertGraphRoster} from './divisionBatch.js';
import {persistDivisionBatch} from './batchPersistence.js';
import {patchObservationDecision} from '../../src/models/patchObservationV3Model.js';
export async function collectPatchV3({root,events,service,heroes,heroesService,now=Date.now,dryRun=true,attempts=[],saveAttempts=async()=>{}}){
 const bundle=await readGraphBundle(root),observations=[...bundle.files.values()].map(bytes=>JSON.parse(bytes).observationPlan).filter(Boolean),patch=events.filter(e=>e.effectiveVerified&&Date.parse(e.effectiveAt)<=now()).sort((a,b)=>Date.parse(a.effectiveAt)-Date.parse(b.effectiveAt)).at(-1)??events.at(-1),decision=patchObservationDecision({patch,events,observations,now:now()});
 const current=now(),recent=attempts.filter(a=>a.region==='asia'&&Date.parse(a.at)<=current&&current-Date.parse(a.at)<86400000);
 if(recent.filter(a=>!a.kind?.startsWith('daily-wide')).length>=2)return {updated:0,requests:0,decision:{collect:false,reason:'attempt-budget'}};
 const retryAt=Math.max(-Infinity,...recent.map(a=>Date.parse(a.retryAt)).filter(Number.isFinite));if(retryAt>current)return {updated:0,requests:0,decision:{collect:false,reason:'provider-cooldown'}};
 if(!decision.collect||dryRun)return {updated:0,requests:decision.collect?3:0,decision,dryRun};
 const attempt={region:'asia',at:new Date(current).toISOString(),targetPatch:decision.targetPatch};attempts.push(attempt);await saveAttempts(attempts);
 if(heroesService){const actual=await heroesService.getHeroes();assertGraphRoster(heroes.map(h=>h.key),actual.heroes);}
 const requestedDivisions=['diamond','master','grandmaster'],requests=requestedDivisions.filter(division=>!service.canReuseStatistics?.({platform:'pc',gamemode:'competitive',region:'asia',division,map:'all'})).length;
 const batch=await collectDivisionBatch({service,region:'asia',heroKeys:heroes.map(h=>h.key),now,requestedDivisions});
 const failed=requestedDivisions.filter(d=>batch.divisions[d].status!=='ok');if(failed.length){const retries=failed.map(d=>batch.divisions[d].retryAt).filter(Boolean).sort();if(retries.length)attempt.retryAt=retries.at(-1);await saveAttempts(attempts);throw Error('Patch v3 incomplete batch; existing observations preserved');}
 if(batch.derived?.diamond_plus?.status==='unavailable')throw Error('Patch component observations are incompatible');
 const start=Date.parse(decision.effectiveAt)+Number(decision.milestone.slice(2))*86400000;if(requestedDivisions.some(d=>Date.parse(batch.divisions[d].collectedAt)<start||Date.parse(batch.divisions[d].collectedAt)>=start+86400000))throw Error('Actual observation is outside the milestone interval');
 batch.observationPlan={...decision,policyVersion:'patch-observations-v3'};batch.heroRoles=Object.fromEntries(heroes.map(h=>[h.key,h.role]));
 const base=new Date(now()).toISOString().replaceAll(':','-');let file=base+'.json',i=1;while(bundle.index.snapshots.some(e=>e.file===file))file=base+'-'+i+++'.json';
 await persistDivisionBatch(root,batch,bundle.index,file);return {updated:1,requests,decision,file};
}
