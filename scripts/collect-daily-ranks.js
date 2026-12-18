import {updateHotArchive} from './lib/hotArchive.js';
import {DAILY_ORIGINAL_DIVISIONS} from './lib/allDailyCollectionV3.js';
import {metricIdentity,observationHash} from '../src/services/statisticsAudit.js';
import {expandDailyLight} from '../src/models/dailyLightModel.js';
import {normalizeOfficialPatches} from '../src/models/officialPatchModel.js';
// No remote side effects. Rates are kept only in the bounded HOT store or patch milestones.
import {readFile,mkdir,open,unlink,writeFile,appendFile} from 'node:fs/promises';
import {restorePublishedRanks,writeRankArchive} from './lib/rankFiles.js';
import {createStatisticsService} from '../src/services/statisticsService.js';
import {createOverfastService} from '../src/services/heroService.js';
import {validateRankArchive,mergeRankArchives} from '../src/models/rankArchiveModel.js';
import {collectDailyRanks} from './lib/dailyRanks.js';
import {collectAllDailyV3} from './lib/allDailyCollectionV3.js';
import {collectPatchV3} from './lib/patchCollectionV3.js';
import {officialPatchEvents} from '../src/models/patchObservationV3Model.js';
import {PATCH_CATALOG} from '../src/data/patchCatalog.js';
import {deriveRoleMeans} from './derive-role-means.js';
const args=process.argv.slice(2),file=new URL('../public/data/ranks/current.json',import.meta.url);
if(!args.includes('--apply'))console.log('Dry-run v3: Asia PC competitive all 16 divisions; 9 original API calls shared by ranks, HOT and means. Patch details only at verified D+1/7/14; no requests or writes.');
else{
 await mkdir(new URL('../public/data/ranks/',import.meta.url),{recursive:true});const lockFile=new URL('collector.lock',file),lock=await open(lockFile,'wx');
 try{
  let previous=validateRankArchive(JSON.parse(await readFile(file,'utf8')));const at=args.indexOf('--restore-url');if(at>=0)previous=mergeRankArchives(previous,await restorePublishedRanks(args[at+1]));let archive=previous;
  if(!args.includes('--restore-only')){
   const {heroes}=await createOverfastService({locale:()=> 'ko-kr'}).getHeroes(),service=createStatisticsService();
   if(args.includes('--legacy')){const result=await collectDailyRanks({service,heroes,previous});if(!result.updated&&result.failures.length)throw Error('No successful update');archive=result.archive;console.log(JSON.stringify({mode:'legacy',requests:result.requests,updated:result.updated,failures:result.failures}));}
   else{
    const ledger='node_modules/.cache/how-adaptive-attempts.json';let attempts=[];try{attempts=JSON.parse(await readFile(ledger,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
    const saveAttempts=async rows=>{await mkdir('node_modules/.cache',{recursive:true});await writeFile(ledger,JSON.stringify(rows)+'\n');};
    const result=await collectAllDailyV3({service,heroes,previous,attempts,saveAttempts,saveArchive:checkpoint=>writeRankArchive(file,checkpoint)});archive=result.archive;archive={...archive,daily:await updateHotArchive(archive.daily,heroes)};
    if(args.includes('--audit-sources')){if(attempts.some(a=>a.region==='asia'&&Date.parse(a.retryAt)>Date.now()))throw Error('Source audit deferred by persisted provider Retry-After');for(const division of DAILY_ORIGINAL_DIVISIONS){const filters={platform:'pc',gamemode:'competitive',region:'asia',division,map:'all'},at=new Date().toISOString();try{const fresh=await service.getStatistics(filters);if(fresh.stale||fresh.error||!fresh.collection)throw Error(fresh.error||'No successful HTTP observation');const prior=archive.daily.frames.filter(f=>f.filters.division===division).at(-1);attempts.push({kind:'daily-wide-source-audit',region:'asia',at,targetPatch:'source-audit:'+division,filters,status:fresh.cached?'reused-valid-response':'http-success',fetchedAt:fresh.fetchedAt,collection:fresh.collection,comparedObservationId:prior?.id??null,sameRecordsAsStored:prior?await observationHash(metricIdentity(expandDailyLight(prior).records))===fresh.collection.recordsHash:null});}catch(error){attempts.push({kind:'daily-wide-source-audit',region:'asia',at,targetPatch:'source-audit:'+division,filters,status:'failed',error:error.message});process.exitCode=1;if(error.retryAt&&/429|503/.test(error.message)){attempts.at(-1).retryAt=new Date(error.retryAt).toISOString();await saveAttempts(attempts);break;}}await saveAttempts(attempts);}}
    if(result.failedAll)process.exitCode=1;const report={mode:'v3-all-grades',daily:{complete:result.complete,missing:result.missing,reason:result.reason,updated:result.updated,observations:result.observations,plannedRequests:result.requests,failures:result.failures},patch:{updated:0,reason:'not-due'}};
    {
     const notes=normalizeOfficialPatches(JSON.parse(await readFile('public/data/patches/notes.json','utf8')));
     let patchLock;try{patchLock=await open('public/data/snapshots/snapshot-collector.lock','wx');report.patch=await collectPatchV3({root:'public/data/snapshots',events:officialPatchEvents(notes,PATCH_CATALOG),service,heroes,dryRun:false,attempts,saveAttempts});if(report.patch.updated)await deriveRoleMeans({apply:true});}
     catch(error){report.patch={updated:0,reason:'failed',error:error.message};console.log('::warning title=Patch observation withheld::'+error.message);}
     finally{if(patchLock){await patchLock.close();await unlink('public/data/snapshots/snapshot-collector.lock');}}
    }
    await mkdir('.artifacts',{recursive:true});await writeFile('.artifacts/data-collection-v3.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));if(process.env.GITHUB_OUTPUT)await appendFile(process.env.GITHUB_OUTPUT,`complete=${result.complete}\nmissing=${result.missing.join(',')}\n`);
   }
  }
  if(JSON.stringify(archive)!==JSON.stringify(JSON.parse(await readFile(file,'utf8'))))await writeRankArchive(file,archive);
 }catch(error){await mkdir('.artifacts',{recursive:true});await writeFile('.artifacts/data-collection-v3.json',JSON.stringify({mode:'v3',status:'failed',error:error.message,remotePublicationAttempted:false},null,2)+'\n');throw error;}finally{await lock.close();await unlink(lockFile);}
}
