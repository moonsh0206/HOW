// Explicit local-only data restore. Never collects provider statistics or writes Git.
import * as fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {restorePublishedRanks,writeRankArchive} from './lib/rankFiles.js';
import {validateRankArchive,mergeRankArchives} from '../src/models/rankArchiveModel.js';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
export async function syncDevRanks({file='public/data/ranks/current.json',url='https://moonsh0206.github.io/HOW/data/ranks/current.json',fetcher=fetch,backupRoot='.artifacts/rank-sync-backups',io=fs,writer=writeRankArchive}={}){
 const target=path.resolve(file),before=await io.readFile(target,'utf8'),local=validateRankArchive(JSON.parse(before));
 let remote;try{remote=await restorePublishedRanks(url,{fetcher});if(remote.generatedAt!==null&&(!Number.isFinite(Date.parse(remote.generatedAt))||remote.cohorts.some(c=>Date.parse(c.collectedAt)>Date.parse(remote.generatedAt))))throw Error('Invalid publication timestamp');}catch(error){return {status:'offline',updated:false,keptAt:local.generatedAt,error:error.message,providerRequests:0};}
 const merged=mergeRankArchives(local,remote);
 if(JSON.stringify(local)===JSON.stringify(merged))return {status:'current',updated:false,localAt:local.generatedAt,remoteAt:remote.generatedAt,providerRequests:0};
 const lockFile=path.join(path.dirname(target),'collector.lock'),lock=await io.open(lockFile,'wx');
 try{
  if(await io.readFile(target,'utf8')!==before)throw Error('Rank file changed during synchronization');
  const backup=path.resolve(backupRoot,new Date().toISOString().replaceAll(':','-')+'-'+process.pid+'.json');await io.mkdir(path.dirname(backup),{recursive:true});await io.writeFile(backup,before,{flag:'wx'});
  await writer(pathToFileURL(target),merged);
  return {status:'updated',updated:true,localAt:local.generatedAt,remoteAt:remote.generatedAt,installedAt:merged.generatedAt,backup,previousDigest:digest(before),providerRequests:0};
 }finally{await lock.close();await io.unlink(lockFile);}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{const r=await syncDevRanks();console.log(JSON.stringify(r,null,2));if(r.status==='offline')console.warn('Local rank data retained; reporting-day and compatibility checks remain active.');}catch(error){console.error(error.message);process.exitCode=1;}}
