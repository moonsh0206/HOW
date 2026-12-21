import {execFileSync} from 'node:child_process';
import {appendFile} from 'node:fs/promises';
import {decidePagesHandoff} from './lib/pagesRevisionHandoff.js';

const token=process.env.GH_TOKEN,repo=process.env.GITHUB_REPOSITORY;
if(!token||!repo||!process.env.GITHUB_OUTPUT)throw Error('Actions token, repository and output are required');
const sha=()=>execFileSync('git',['ls-remote','origin','refs/heads/main'],{encoding:'utf8'}).split(/\s+/)[0];
const localSha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
async function api(path,method='GET',body){const response=await fetch(`https://api.github.com/repos/${repo}/${path}`,{method,headers:{Authorization:`Bearer ${token}`,Accept:'application/vnd.github+json','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}) ,signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error(`GitHub ${method} ${path}: HTTP ${response.status}`);return response.status===204?null:response.json();}
const result=await decidePagesHandoff({
 localSha,remoteSha:async()=>sha(),
 listPagesRuns:async latest=>(await api(`actions/workflows/pages.yml/runs?head_sha=${latest}&per_page=20`)).workflow_runs,
 publishedCurrent:async()=>{if(!process.env.HOW_GRAPH_PUBLIC_URL)return false;try{return /Graph publication needed: false/.test(execFileSync(process.execPath,['scripts/graph-archive.js','publication-needed'],{encoding:'utf8',timeout:20000}));}catch{return false;}},
 dispatchPages:async()=>{await api('actions/workflows/pages.yml/dispatches','POST',{ref:'main'});}
});
await appendFile(process.env.GITHUB_OUTPUT,`superseded=${result.superseded}\nreason=${result.reason}\nlatest_sha=${result.sha}\n`);
console.log(`Pages revision: ${result.reason} (${localSha.slice(0,7)} → ${result.sha.slice(0,7)})`);
if(result.superseded){console.log(`::notice::Old artifact withheld; ${result.reason} for main ${result.sha}.`);if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,`Pages publication superseded: ${result.reason}, latest main ${result.sha}. Persisted source data remains intact.\n`);}
