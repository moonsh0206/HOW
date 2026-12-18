// Bounded transport retries; stale cached bodies never substitute for a failed request.
export function officialSourceHTTP({fetcher,state,save,now,requests,diagnostics,wait=ms=>new Promise(r=>setTimeout(r,ms))}){
 return async function get(url){
  for(let attempt=1;attempt<=3;attempt++){
   const clock=Date.parse(now()),cached=state[url],row={url,attempt,at:now(),cache:cached?.body?'present':'empty'};diagnostics.push(row);
   if(cached?.until>clock){row.kind='cooldown';row.retryAt=new Date(cached.until).toISOString();throw Error('Official Retry-After cooldown until '+row.retryAt);}
   try{
    const headers={};if(cached?.etag)headers['If-None-Match']=cached.etag;else if(cached?.modified)headers['If-Modified-Since']=cached.modified;
    requests.push(url);const r=await fetcher(url,{headers,signal:AbortSignal.timeout(20000)});row.status=r.status;
    if(r.status===304&&cached?.body){row.kind='not-modified';return cached.body;}
    if(!r.ok){
     row.kind='http';row.retryAfter=r.headers.get('retry-after');
     const until=/^\d+$/.test(row.retryAfter??'')?clock+Number(row.retryAfter)*1000:Date.parse(row.retryAfter??'');
     if(Number.isFinite(until)&&until>clock){state[url]={...cached,until};row.retryAt=new Date(until).toISOString();await save();}
     await r.body?.cancel();throw Error('Official HTTP '+r.status);
    }
    const html=await r.text();if(html.length>2000000){row.kind='validation';throw Error('Official page too large');}
    state[url]={body:html,etag:r.headers.get('etag'),modified:r.headers.get('last-modified'),lastSuccessAt:now()};await save();row.kind='ok';return html;
   }catch(error){
    row.kind??=error.name==='TimeoutError'?'timeout':'network';row.error=error.message;row.code=error.cause?.code??error.code??null;
    state[url]={...state[url],lastFailure:{at:now(),kind:row.kind,status:row.status??null,error:row.error,code:row.code}};await save();
    const transient=row.kind==='timeout'||row.kind==='network'&& !/CERT|TLS/.test(row.code??'')||[408,429,500,502,503,504].includes(row.status);
    const delay=Math.max(500*2**(attempt-1),(state[url]?.until??clock)-clock);
    if(!transient||attempt===3||delay>2000)throw error;
    row.retryDelayMs=delay;await wait(delay);
   }
  }
 };
}
