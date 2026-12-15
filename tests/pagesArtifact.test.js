import test from 'node:test';
import assert from 'node:assert/strict';
import {waitForPagesArtifact} from '../scripts/lib/pagesArtifact.js';
test('Pages propagation is bounded and checked against the same run before deployment',async()=>{
 let calls=0;const waits=[],options={repo:'test/HOW',runId:123,token:'fixture',delay:async ms=>waits.push(ms),fetcher:async url=>{assert.match(url,/runs\/123\/artifacts/);calls++;return Response.json({artifacts:calls<3?[]:[{id:42,name:'github-pages',expired:false,size_in_bytes:100}]});}};
 assert.equal((await waitForPagesArtifact(options)).id,42);assert.equal(calls,3);assert.deepEqual(waits,[5000,10000]);
 await assert.rejects(waitForPagesArtifact({...options,attempts:2,fetcher:async()=>Response.json({artifacts:[]})}),/bounded retries/);
 await assert.rejects(waitForPagesArtifact({...options,fetcher:async()=>new Response('',{status:403})}),/403/);
 await assert.rejects(waitForPagesArtifact({...options,fetcher:async()=>new Response('',{status:429,headers:{'retry-after':'120'}})}),/Retry-After/);
});
