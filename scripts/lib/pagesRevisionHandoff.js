export async function decidePagesHandoff({localSha,remoteSha,listPagesRuns,publishedCurrent,dispatchPages}){
 if(!/^[0-9a-f]{40}$/.test(localSha))throw Error('Invalid checked-out main revision');
 for(let attempt=0;attempt<2;attempt++){
  const latest=await remoteSha();if(!/^[0-9a-f]{40}$/.test(latest))throw Error('Invalid remote main revision');
  if(latest===localSha)return {superseded:false,reason:'main-unchanged',sha:latest};
  const runs=await listPagesRuns(latest);
  if(!Array.isArray(runs))throw Error('Pages run lookup failed');
  if(runs.some(run=>run.head_sha===latest&&['queued','pending','waiting','in_progress','requested'].includes(run.status)))return {superseded:true,reason:'latest-pages-pending',sha:latest};
  if(runs.some(run=>run.head_sha===latest&&run.conclusion==='success')&&await publishedCurrent())return {superseded:true,reason:'latest-pages-already-published',sha:latest};
  if(await remoteSha()!==latest)continue;
  await dispatchPages(latest);return {superseded:true,reason:'latest-pages-dispatched',sha:latest};
 }
 throw Error('main changed repeatedly during bounded Pages handoff');
}
