export async function waitForPagesArtifact({repo,runId,token,fetcher=fetch,delay=ms=>new Promise(resolve=>setTimeout(resolve,ms)),attempts=4}={}){
 if(!/^[-\w.]+\/[-\w.]+$/.test(repo??'')||!/^\d+$/.test(String(runId))||!token)throw Error('Pages artifact repository, run and token required');
 let last='Artifact not visible';
 for(let i=0;i<attempts;i++){
  let r;try{r=await fetcher(`https://api.github.com/repos/${repo}/actions/runs/${runId}/artifacts?per_page=100`,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(15000)});}catch(error){last=error.message;if(i+1<attempts){await delay((i+1)*5000);continue;}throw Error('Artifact API unavailable after bounded retries: '+last);}
  if(r.ok){const data=await r.json(),artifacts=data.artifacts?.filter(a=>a.name==='github-pages'&&!a.expired&&a.size_in_bytes>0)??[];
   // A rerun keeps artifacts from earlier attempts under the same run ID.
   // The most recently created nonempty Pages artifact is the current upload.
   artifacts.sort((a,b)=>Date.parse(b.created_at??0)-Date.parse(a.created_at??0)||b.id-a.id);
   if(artifacts.length)return artifacts[0];last='Uploaded github-pages artifact is not visible yet';}
  else{last='Artifact API HTTP '+r.status;if(![429,500,502,503,504].includes(r.status))throw Error(last);}
  if(i+1<attempts){const retry=r.headers.get('retry-after'),seconds=/^\d+$/.test(retry??'')?Number(retry):0;if(seconds>60)throw Error(last+'; Retry-After exceeds this run budget');await delay(Math.max((i+1)*5000,seconds*1000));}
 }throw Error(last+' after bounded retries; stored observations remain safe');
}
