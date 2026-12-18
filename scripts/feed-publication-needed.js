import {readFile,appendFile} from 'node:fs/promises';
const file=process.argv[2];
if(!['how-live-events.json','shop/overwatch.json'].includes(file))throw Error('Unexpected publication target');
const [owner,repo]=process.env.GITHUB_REPOSITORY.split('/');
const base=`https://${owner}.github.io/${repo===owner+'.github.io'?'':repo+'/'}`;
const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const expected=stable(JSON.parse(await readFile('public/data/'+file,'utf8')));let needed=true;
try{const r=await fetch(base+'data/'+file+'?verify='+Date.now(),{signal:AbortSignal.timeout(15000),cache:'no-cache'});if(r.ok)needed=stable(await r.json())!==expected;}catch(error){console.log('Publication verification unavailable: '+error.message);}
if(process.env.GITHUB_OUTPUT)await appendFile(process.env.GITHUB_OUTPUT,`needed=${needed}\n`);
console.log(JSON.stringify({file,publicationRequired:needed}));
