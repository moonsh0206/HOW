// Explicit developer-only restore. No provider collection, Git writes or publishing.
import {readFile,writeFile,mkdir,mkdtemp,rename,rm,open} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {readGraphBundle,mergeGraphBundles,createGraphRepository} from './lib/graphArchive.js';
import {validateRankArchive,mergeRankArchives} from '../src/models/rankArchiveModel.js';
import {normalizeRoleMeanArchive} from '../src/models/roleMeanModel.js';
import {statisticsQuery} from '../src/models/statisticsModel.js';
import {stableJSON} from '../src/models/snapshotV2Model.js';
import {deriveRoleMeans} from './derive-role-means.js';
const json=async file=>JSON.parse(await readFile(file,'utf8'));
export async function syncGraphData({remote,remoteMeans,root='public/data',backupRoot='.artifacts/graph-sync-backups',apply=false}={}){
 const local=await readGraphBundle(path.join(root,'snapshots')),bundle=mergeGraphBundles(local,remote.bundle);
 const ranks=mergeRankArchives(validateRankArchive(await json(path.join(root,'ranks/current.json'))),validateRankArchive(remote.daily));
 const oldMeans=normalizeRoleMeanArchive(await json(path.join(root,'role-means/observations.json')));
 const rows=new Map(oldMeans.observations.map(r=>[statisticsQuery(r.filters)+':'+r.collectedAt,r]));
 if(remoteMeans){normalizeRoleMeanArchive(remoteMeans);if(stableJSON(oldMeans.roster)!==stableJSON(remoteMeans.roster))throw Error('Role roster conflict');for(const row of remoteMeans.observations){const id=statisticsQuery(row.filters)+':'+row.collectedAt;if(rows.has(id)&&stableJSON(rows.get(id))!==stableJSON(row))throw Error('Role observation conflict');rows.set(id,row);}}
 const stage=await mkdtemp(path.join(tmpdir(),'how-graph-sync-'));
 try{
  await mkdir(path.join(stage,'snapshots'));await mkdir(path.join(stage,'role-means'));
  for(const [file,bytes]of bundle.files)await writeFile(path.join(stage,'snapshots',file),bytes);
  await writeFile(path.join(stage,'snapshots/index.json'),JSON.stringify(bundle.index));
  await writeFile(path.join(stage,'role-means/observations.json'),JSON.stringify({...oldMeans,observations:[...rows.values()]}));
  const derived=await deriveRoleMeans({directory:path.join(stage,'snapshots'),output:path.join(stage,'role-means/observations.json'),apply:true});
  const candidates=new Map([...bundle.files].map(([file,bytes])=>['snapshots/'+file,bytes]));
  candidates.set('ranks/current.json',JSON.stringify(ranks)+'\n');candidates.set('role-means/observations.json',await readFile(path.join(stage,'role-means/observations.json'),'utf8'));candidates.set('snapshots/index.json',JSON.stringify(bundle.index,null,2)+'\n');
  const changes=[];for(const [file,bytes]of candidates){let old=null;try{old=await readFile(path.join(root,file),'utf8');}catch(e){if(e.code!=='ENOENT')throw e;}if(old!==bytes)changes.push({file,bytes,old});}
  const result={applied:false,sourceSha:remote.sha??null,changedFiles:changes.map(c=>c.file),snapshotFiles:bundle.files.size,dailyFrames:ranks.daily?.frames.length??0,roleMeans:derived.observations,providerRequests:0};
  if(!apply||!changes.length)return result;
  const lockPath=path.join(root,'graph-sync.lock'),lock=await open(lockPath,'wx');
  try{
  for(const c of changes){let current=null;try{current=await readFile(path.join(root,c.file),'utf8');}catch(e){if(e.code!=='ENOENT')throw e;}if(current!==c.old)throw Error('Local archive changed during synchronization');}
  const backup=path.join(backupRoot,new Date().toISOString().replaceAll(':','-')+'-'+process.pid);await mkdir(backup,{recursive:true});
  for(const {file,old}of changes)if(old!==null){const dest=path.join(backup,file);await mkdir(path.dirname(dest),{recursive:true});await writeFile(dest,old);}
  await writeFile(path.join(backup,'manifest.json'),JSON.stringify({sourceSha:result.sourceSha,files:changes.map(c=>({file:c.file,previous:c.old===null?null:createHash('sha256').update(c.old).digest('hex')}))},null,2));
  // Every archive is validated before the first public write. Publish immutable
  // source files first and the index last; retain pre-sync bytes in a local backup.
  const installed=[];try{for(const c of changes){const target=path.join(root,c.file),pending=target+'.'+path.basename(stage)+'.pending';await mkdir(path.dirname(target),{recursive:true});try{await writeFile(pending,c.bytes,{flag:'wx'});await rename(pending,target);installed.push(c);}finally{await rm(pending,{force:true});}}}catch(error){for(const c of installed.reverse()){const target=path.join(root,c.file);if(c.old!==null)await writeFile(target,c.old);else await rm(target);}throw error;}
  return {...result,applied:true,backup};
  }finally{await lock.close();await rm(lockPath);}
 }finally{if(!path.resolve(stage).startsWith(path.resolve(tmpdir())+path.sep+'how-graph-sync-'))throw Error('Unsafe staging path');await rm(stage,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{const args=process.argv.slice(2),from=args.indexOf('--from'),means=args.indexOf('--published-means');let remote,remoteMeans;
  if(from>=0){const directory=args[from+1];remote={bundle:{index:await json(path.join(directory,'index.json')),files:new Map()},daily:await json(path.join(directory,'daily.json'))};for(const file of new Set(remote.bundle.index.snapshots.map(e=>e.file))){if(!/^\d{4}-\d{2}-\d{2}T[\dZ.-]+\.json$/.test(file))throw Error('Unsafe graph path');remote.bundle.files.set(file,await readFile(path.join(directory,file),'utf8'));}}
  else remote=await createGraphRepository({repo:'moonsh0206/HOW',token:process.env.GH_TOKEN}).read();
  if(means>=0)remoteMeans=await json(args[means+1]);
  else if(from<0){const response=await fetch('https://moonsh0206.github.io/HOW/data/role-means/observations.json',{cache:'no-cache',signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error('Published role means unavailable');remoteMeans=await response.json();}
  console.log(JSON.stringify(await syncGraphData({remote,remoteMeans,apply:args.includes('--apply')}),null,2));
 }catch(error){console.error(error.message);process.exitCode=1;}
}
