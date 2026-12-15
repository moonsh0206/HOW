import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {liveEvent,remainingParts} from '../src/models/dashboardLiveModel.js';
import {normalizeShop,shopItems,shopStale,shopImageCandidates,localizedShopName} from '../src/models/shopModel.js';
import {setLanguage} from '../src/i18n/i18n.js';
import {createDashboardLiveView} from '../src/views/dashboardLiveView.js';
import {createDashboardFeedsService} from '../src/services/dashboardFeedsService.js';
import {collectShop} from '../scripts/collect-shop.js';
const now=Date.parse('2026-12-14T08:00:00Z');
const event={active:true,startAt:'2026-12-14T07:00:00Z',endAt:'2026-12-14T09:00:00Z',verificationStatus:'official',endVerification:'official',sourceUrl:'https://overwatch.blizzard.com/en-us/news/123/season/'};
const item={id:'test',itemKey:'ow:test',name:'Test skin',type:'Skin',price:{amount:1000,regular:2000,currency:'Coins'},availability:{until:'2026-12-15T08:00:00Z'},sourceUrl:'https://us.shop.battle.net/en-us/test',contents:[],images:{card:'https://example.com/test.jpg'}};
const raw=(items=[item])=>({data:{game:'overwatch',updatedAt:new Date(now).toISOString(),stale:false,sections:[{items}]},meta:{attribution:{url:'https://itemshop.gg/overwatch'}}});
test('recorded public API subset keeps the real USD skin bundle and ignores contradictory discount badges',async()=>{
 const payload=JSON.parse(await fs.readFile('tests/fixtures/itemshop-overwatch.json','utf8'));
 const result=normalizeShop(payload,{now:Date.parse(payload.data.updatedAt)});
 assert.equal(result.items.length,2);
 assert.equal(result.items.find(i=>i.name.includes('Zarya')).price.currency,'USD');
 const royal=result.items.find(i=>i.name==='Royal Suit Mega Bundle');
 assert.equal(royal.discount,null);assert.equal(royal.status,null);
});
test('live event windows are validated, drive wins and expired/future/malformed events disappear',()=>{
 const data={schemaVersion:1,competitiveDrive:event,competitiveSeason:{...event,seasonNumber:6}};
 assert.equal(liveEvent(data,now).kind,'drive');
 assert.equal(liveEvent({...data,competitiveDrive:{...event,active:false}},now).kind,'season');
 for(const v of [null,{}, {...data,competitiveDrive:{...event,endAt:'invalid'},competitiveSeason:null}])assert.equal(liveEvent(v,now),null);
 assert.equal(liveEvent(data,now+3600000),null);assert.equal(liveEvent(data,now-7200000),null);
 assert.deepEqual(remainingParts(event.endAt,now),{days:0,hours:1,minutes:0});
});
test('shop classifications preserve currencies, real discounts, first observations and confirmed returns',()=>{
 const first=normalizeShop(raw([item,{...item,itemKey:'usd',badge:'New',price:{amount:39.99,regular:null,currency:'USD'}}]),{now});
 assert.equal(first.items.find(i=>i.itemKey==='usd').price.currency,'USD');assert.equal(first.items[0].status,'new');
 assert.equal(first.items[1].discount,50);assert.equal(first.items[1].status,'sale');assert.equal(first.imagesEnabled,false);
 const plain={...item,price:{amount:1900,regular:1900,currency:'Coins'},badge:'47% off'};
 const baseline=normalizeShop(raw([plain]),{now});assert.equal(baseline.items[0].status,null);assert.equal(baseline.items[0].discount,null);
 const gone=normalizeShop(raw([]),{now:now+1000,previous:baseline});
 assert.equal(normalizeShop(raw([plain]),{now:now+2000,previous:gone}).items[0].status,'returning');
 assert(shopStale(first,now+13*3600000));assert(!shopStale(first,now));
});
test('shop excludes expired, sold-out, future, unsupported and coin-only products without inventing prices',()=>{
 const sample=raw([{...item,availability:{until:new Date(now-1).toISOString()}},{...item,soldOut:true},{...item,availability:{from:new Date(now+1).toISOString()}},{...item,name:'Coins',type:'Currency'},{...item,sourceUrl:'javascript:alert(1)'},{...item,availability:{until:'broken'}}]);
 assert.equal(normalizeShop(sample,{now}).items.length,0);
 const none=normalizeShop(raw([{...item,price:null}]),{now});assert.equal(none.items[0].price.amount,null);assert.equal(none.items[0].discount,null);
 assert.equal(shopItems(null,now).length,0);assert.throws(()=>normalizeShop({}, {now}));
});
test('same-origin feeds share requests and fail silently',async()=>{
 let calls=0;const service=createDashboardFeedsService({base:'/HOW/',fetcher:async url=>{calls++;assert.equal(url,'/HOW/data/shop/overwatch.json');throw Error('offline');}});
 assert.deepEqual(await Promise.all([service.get('shop/overwatch.json'),service.get('shop/overwatch.json')]),[null,null]);assert.equal(calls,1);
});
test('widget expires events, hides missing data, keeps images disabled and renders USD distinctly',async()=>{
 const dom=new JSDOM('<header></header><section></section>'),old=globalThis.document;globalThis.document=dom.window.document;
 let clock=now;const host=document.querySelector('header'),shopHost=document.querySelector('section');
 const widget=createDashboardLiveView({eventHost:host,shopHost,now:()=>clock,service:{get:async file=>file==='how-live-events.json'?{schemaVersion:1,competitiveDrive:event}:normalizeShop(raw([{...item,price:{amount:39.99,currency:'USD'}}]),{now})}});
 try{widget.setActive(true);await new Promise(r=>setImmediate(r));assert(host.querySelector('.live-drive'));assert.match(shopHost.textContent,/US\$ 39.99/);assert.equal(shopHost.querySelector('.shop-currency-icon'),null);assert.equal(shopHost.querySelector('img'),null);assert.equal(shopHost.querySelector('.shop-track').hasAttribute('data-swipe-ignore'),true);assert.equal(shopHost.querySelector('.shop-footer a').href,'https://itemshop.gg/overwatch');clock+=3600000;widget.translate();assert(host.hidden);assert.equal(host.children.length,0);
 }finally{widget.destroy();globalThis.document=old;dom.window.close();}
});
test('approved external image uses lazy card/render fallback; discount shows saving in its original currency',async()=>{
 const dom=new JSDOM('<header></header><section></section>'),old=globalThis.document;globalThis.document=dom.window.document;
 const eventHost=document.querySelector('header'),shopHost=document.querySelector('section');
 const snapshot=normalizeShop(raw([{...item,images:{card:'https://example.com/card.png',render:'https://example.com/render.png'}}]),{now});snapshot.imagesEnabled=true;
 const widget=createDashboardLiveView({eventHost,shopHost,now:()=>now,service:{get:async f=>f==='how-live-events.json'?{}:snapshot}});
 try{widget.setActive(true);await new Promise(r=>setImmediate(r));const img=shopHost.querySelector('img');assert(img);assert.equal(img.loading,'lazy');img.dispatchEvent(new dom.window.Event('error'));assert.equal(img.src,'https://example.com/render.png');img.dispatchEvent(new dom.window.Event('error'));assert.equal(shopHost.querySelector('img'),null);assert(shopHost.querySelector('.shop-placeholder'));assert.equal(shopHost.querySelector('.shop-currency-icon').getAttribute('viewBox'),'0 0 24 24');assert.equal(shopHost.querySelector('.shop-currency-icon').getAttribute('aria-hidden'),'true');assert.equal(shopHost.querySelector('.shop-discount').textContent,'−50%');assert.match(shopHost.querySelector('.shop-pricing-detail small').textContent,/1,000/);assert.equal(shopHost.querySelector('h3').title,'Test skin');assert.equal(shopHost.querySelector('.shop-caption'),null);assert.equal(shopHost.querySelectorAll('.shop-prices s').length,1);
 }finally{widget.destroy();globalThis.document=old;dom.window.close();}
});
test('a later static feed failure preserves the last shop observation and its original timestamp',async()=>{
 const dom=new JSDOM('<header></header><section></section>'),old=globalThis.document;globalThis.document=dom.window.document;
 let failed=false;const snapshot=normalizeShop(raw(),{now}),eventHost=document.querySelector('header'),shopHost=document.querySelector('section');
 const widget=createDashboardLiveView({eventHost,shopHost,now:()=>now,service:{get:async file=>file==='how-live-events.json'?null:failed?null:snapshot}});
 try{widget.setActive(true);await new Promise(r=>setImmediate(r));assert.equal(shopHost.querySelectorAll('.shop-card').length,1);const footer=shopHost.querySelector('.shop-footer').textContent;failed=true;widget.setActive(false);widget.setActive(true);await new Promise(r=>setImmediate(r));assert.equal(shopHost.querySelectorAll('.shop-card').length,1);assert.equal(shopHost.querySelector('.shop-footer').textContent,footer);
 }finally{widget.destroy();globalThis.document=old;dom.window.close();}
});
test('collector reuses fingerprint/ETag, renews cached observations, and preserves files on 429 or malformed data',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'how-shop-')),file=path.join(dir,'shop.json'),stateFile=path.join(dir,'http.json');
 const rotation={data:{overwatch:{fingerprint:'one'}}};let calls=[];
 const fetcher=async(url,options)=>{calls.push([url,options.headers]);return new Response(JSON.stringify(url.endsWith('/rotations')?rotation:raw()),{headers:{etag:'"test"'}});};
 try{
  assert.equal((await collectShop({file,stateFile,fetcher,now,apply:true})).items,1);assert.equal(calls.length,2);
  calls=[];assert.equal((await collectShop({file,stateFile,fetcher,now:now+1000,apply:true})).changed,false);assert.equal(calls.length,1);
  const revalidated=await collectShop({file,stateFile,now:now+7*3600000,apply:true,fetcher:async(url,options)=>{assert.equal(options.headers['If-None-Match'],'"test"');return new Response(null,{status:304});}});
  assert(revalidated.changed);const before=await fs.readFile(file,'utf8');
  const limited=await collectShop({file,stateFile,now:now+8*3600000,apply:true,fetcher:async()=>new Response('',{status:429,headers:{'retry-after':'9000'}})});assert.equal(limited.status,'cached-on-error');assert.equal(await fs.readFile(file,'utf8'),before);
  assert.equal((await collectShop({file,stateFile,now:now+8*3600000+1000,apply:true,fetcher:()=>{throw Error('should not request');}})).status,'retry-after');
  const bad=await collectShop({file,stateFile,now:now+12*3600000,apply:true,fetcher:async()=>new Response('{}')});assert.equal(bad.changed,false);assert.equal(await fs.readFile(file,'utf8'),before);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('HTTP state from an unpublished candidate never validates a different public snapshot',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'how-shop-publication-')),file=path.join(dir,'shop.json'),stateFile=path.join(dir,'state.json');
 let requests=0;const fetcher=async(url,opts)=>{requests++;if(url.endsWith('/overwatch'))assert.equal(opts.headers['If-None-Match'],undefined);return new Response(JSON.stringify(url.endsWith('/rotations')?{data:{overwatch:{fingerprint:'same'}}}:raw()),{headers:{etag:'"candidate"'}});};
 try{await collectShop({file,stateFile,fetcher,now,apply:true});const old=JSON.parse(await fs.readFile(file,'utf8'));old.items[0].name='Older published body';await fs.writeFile(file,JSON.stringify(old));requests=0;
 const result=await collectShop({file,stateFile,fetcher,now:now+1000,apply:true});assert(result.changed);assert.equal(requests,2);assert.equal(JSON.parse(await fs.readFile(file,'utf8')).items[0].name,'Test skin');
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('image discovery prefers card landscape variants and follows render/icon/content candidates without mutating the source',()=>{
 const source={images:{card:[{url:'https://example.com/portrait',width:400,height:900},{url:'https://example.com/card',width:900,height:500}],render:'https://example.com/render',icon:'javascript:alert(1)'},contents:[{type:'Skin',image:'https://example.com/skin'},{type:'Coins',images:{icon:'https://example.com/coin'}}]};
 const before=structuredClone(source);assert.deepEqual(shopImageCandidates(source),['https://example.com/card','https://example.com/portrait','https://example.com/render','https://example.com/skin']);assert.deepEqual(source,before);
 const normalized=normalizeShop(raw([{...item,...source}]),{now});assert.deepEqual(normalized.items[0].imageCandidates,shopImageCandidates(source));
});
test('shop names prefer supplied API localization, then versioned itemKey mapping, then the unchanged original',async()=>{
 const catalog=JSON.parse(await fs.readFile('public/data/shop/localizations.json','utf8')),row={itemKey:'ow:bundle:2139874',name:'Zarya - Complete Mythic Weapon Skin Bundle'};
 assert.match(localizedShopName(row,'ko',catalog),/자리야/);assert.match(localizedShopName(row,'ja',catalog),/ザリア/);assert.equal(localizedShopName(row,'en',catalog),row.name);
 assert.equal(localizedShopName({...row,localizedNames:{ko:'API 공식 이름'}},'ko',catalog),'API 공식 이름');
 assert.equal(localizedShopName({...row,name:'Revised product name'},'ko',catalog),'Revised product name');
 assert.equal(localizedShopName({...row,itemKey:'unknown'},'ja',catalog),row.name);
});
test('localized cards are a single keyboard accessible link with no repeated official-item text',async()=>{
 const dom=new JSDOM('<header></header><section></section>'),old=globalThis.document;globalThis.document=dom.window.document;
 const catalog=JSON.parse(await fs.readFile('public/data/shop/localizations.json','utf8')),snapshot=normalizeShop(raw([{...item,itemKey:'ow:bundle:2139874',name:'Zarya - Complete Mythic Weapon Skin Bundle'}]),{now});
 const widget=createDashboardLiveView({eventHost:document.querySelector('header'),shopHost:document.querySelector('section'),now:()=>now,service:{get:async file=>file==='shop/localizations.json'?catalog:file==='shop/overwatch.json'?snapshot:null}});
 try{widget.setActive(true);await new Promise(r=>setImmediate(r));for(const [language,text] of [['ko','자리야'],['ja','ザリア'],['en','Zarya']]){setLanguage(language);widget.translate();const card=document.querySelector('.shop-card');assert.equal(card.tagName,'A');assert.match(card.querySelector('h3').textContent,new RegExp(text));assert.equal(card.target,'_blank');assert.match(card.rel,/noopener/);assert.equal(card.querySelector('a'),null);assert.equal(document.querySelector('.shop-official'),null);assert(card.querySelector('.shop-link-icon'));assert.equal(card.querySelector('.shop-prices').firstElementChild.tagName,'S');}}
 finally{widget.destroy();setLanguage('ko');globalThis.document=old;dom.window.close();}
});
