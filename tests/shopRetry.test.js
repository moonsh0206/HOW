import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {collectShop} from '../scripts/collect-shop.js';

test('shop feed retries a transient transport failure once and preserves the prior file on lasting failure',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'how-shop-retry-'));
 try{
  const file=path.join(root,'shop.json'),stateFile=path.join(root,'http.json'),now=Date.parse('2026-12-14T08:00:00Z');
  const fixture=await fs.readFile('tests/fixtures/itemshop-overwatch.json','utf8');let calls=0,waits=0;
  const fetcher=async url=>{calls++;if(calls===1)throw Error('temporary network reset');if(url.endsWith('/rotations'))return new Response(JSON.stringify({data:{overwatch:{fingerprint:'fixture'}}}));return new Response(fixture);};
  const result=await collectShop({file,stateFile,now,apply:true,fetcher,wait:async()=>{waits++;}});
  assert.equal(result.status,'ready');assert.equal(calls,3);assert.equal(waits,1);
  const before=await fs.readFile(file,'utf8');
  const failed=await collectShop({file,stateFile,now:now+7*3600000,apply:true,fetcher:async()=>new Response('busy',{status:429,headers:{'retry-after':'3600'}}),wait:async()=>assert.fail('long Retry-After must not retry')});
  assert.equal(failed.status,'cached-on-error');assert.equal(await fs.readFile(file,'utf8'),before);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
