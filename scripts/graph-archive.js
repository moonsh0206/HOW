import {validateRankArchive,mergeRankArchives} from '../src/models/rankArchiveModel.js';
import {writeRankArchive} from './lib/rankFiles.js';
// Remote writes are only available to the explicitly enabled future Actions job.
import {readFile,writeFile,mkdir,appendFile} from 'node:fs/promises';
import {createGraphRepository,readGraphBundle,installGraphBundle,verifyGraphPublication,verifyRoleMeanPublication,verifyHeroHistoryPublication} from './lib/graphArchive.js';
import {mergeHeroHistory} from '../src/models/heroHistoryArchiveModel.js';
const mode=process.argv[2],bootstrap=process.argv.includes('--bootstrap');
if(!['restore','persist','verify-public','publication-needed'].includes(mode))throw Error('Usage: graph-archive.js restore [--bootstrap] | persist --apply | verify-public | publication-needed');
const root='public/data/snapshots',repository=createGraphRepository({repo:process.env.GITHUB_REPOSITORY??'moonsh0206/HOW',token:process.env.GH_TOKEN});
async function readHeroHistory(root='public/data/hero-history'){
 const index=JSON.parse(await readFile(`${root}/index.json`,'utf8')),files=new Map();for(const month of index.months)files.set(month,JSON.parse(await readFile(`${root}/${month}.json`,'utf8')));return {...index,files};
}
if(mode==='restore'){
 const remote=await repository.read({bootstrap});await installGraphBundle(root,remote.bundle);
 if(remote.daily){const target=new URL('../public/data/ranks/current.json',import.meta.url),local=validateRankArchive(JSON.parse(await readFile(target,'utf8')));await writeRankArchive(target,mergeRankArchives(local,remote.daily));}
 const history=mergeHeroHistory(remote.heroArchive,validateRankArchive(JSON.parse(await readFile('public/data/ranks/current.json','utf8'))).daily),historyRoot='public/data/hero-history';await mkdir(historyRoot,{recursive:true});
 for(const month of history.months)await writeFile(`${historyRoot}/${month}.json`,JSON.stringify(history.files.get(month))+'\n');
 await writeFile(`${historyRoot}/index.json`,JSON.stringify({version:history.version,months:history.months})+'\n');
 await mkdir('node_modules/.cache',{recursive:true});await writeFile('node_modules/.cache/how-adaptive-attempts.json',JSON.stringify(remote.attempts));
 console.log(`Restored ${remote.bundle.files.size} durable graph files; existing observations preserved.`);
}else if(mode==='persist'){
 if(!process.argv.includes('--apply')||process.env.GITHUB_ACTIONS!=='true')throw Error('Graph remote persistence requires Actions and --apply');
 const previous=await repository.read({bootstrap}),bundle=await readGraphBundle(root);
 const attempts=JSON.parse(await readFile('node_modules/.cache/how-adaptive-attempts.json','utf8'));
 console.log(`Durable graph commit: ${await repository.persist(previous,bundle,attempts,validateRankArchive(JSON.parse(await readFile('public/data/ranks/current.json','utf8'))))}`);
}else if(mode==='publication-needed'){
 const base=new URL(process.env.HOW_GRAPH_PUBLIC_URL);if(base.protocol!=='https:'||!base.pathname.endsWith('/'))throw Error('HTTPS graph directory URL ending in / required');
 const expected=await readGraphBundle(root);let needed=true;
 try{await verifyGraphPublication({base,expected,attempts:1});const local=validateRankArchive(JSON.parse(await readFile('public/data/ranks/current.json','utf8'))),response=await fetch(new URL('../ranks/current.json',base),{cache:'no-cache',signal:AbortSignal.timeout(12000)});if(!response.ok||JSON.stringify(validateRankArchive(await response.json()))!==JSON.stringify(local))throw Error('Daily archive publication differs');await verifyHeroHistoryPublication({base,expected:await readHeroHistory(),attempts:1});needed=false;}catch(error){console.log(`Publication needed: ${error.message}`);}
 if(process.env.GITHUB_OUTPUT)await appendFile(process.env.GITHUB_OUTPUT,`needed=${needed}\n`);
 console.log(`Graph publication needed: ${needed}`);
}else{
 const expected=await readGraphBundle('dist/data/snapshots');
 await verifyGraphPublication({base:process.env.HOW_GRAPH_PUBLIC_URL,expected});
 await verifyRoleMeanPublication({base:process.env.HOW_GRAPH_PUBLIC_URL,expected:JSON.parse(await readFile('dist/data/role-means/observations.json','utf8'))});
 await verifyHeroHistoryPublication({base:process.env.HOW_GRAPH_PUBLIC_URL,expected:await readHeroHistory('dist/data/hero-history')});
 console.log(`Confirmed ${expected.files.size} graph files and derived role means via public HTTP.`);
}
