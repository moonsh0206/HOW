import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {createRoutingController} from '../src/controllers/routingController.js';
import {createHeroModel} from '../src/models/heroModel.js';
import {dashboardPlayerSearch} from '../src/views/dashboardPlayerSearch.js';
const flush=async()=>{for(let i=0;i<5;i++)await new Promise(r=>setImmediate(r));};
async function setup({motion=true}={}){
 const dom=new JSDOM(await readFile(new URL('../index.html',import.meta.url),'utf8'),{url:'https://example.test/#/dashboard',pretendToBeVisual:true});
 const prior={window:globalThis.window,document:globalThis.document,location:globalThis.location};Object.assign(globalThis,{window:dom.window,document:dom.window.document,location:dom.window.location});window.scrollTo=()=>{};
 const exits=[],calls=[];if(motion)window.Element.prototype.animate=function(frames,options){let resolve;const finished=options.duration===120?new Promise(r=>{resolve=r;exits.push(r);}):Promise.resolve();return {finished,pause(){},play(){},cancel(){resolve?.();}};};
 const router=createRoutingController({model:createHeroModel(),detailService:{},detailView:{},playerProvider:{search(query){return new Promise((resolve,reject)=>calls.push({query,resolve,reject}));}}});router.start();
 const decoration=dashboardPlayerSearch();document.querySelector('#dashboard-page').append(decoration.form);
 return {dom,router,calls,submit(value){decoration.form.querySelector('input').value=value;decoration.form.dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true}));},async commit(){exits.splice(0).forEach(r=>r());await flush();},close(){decoration.destroy();router.stop();dom.window.close();Object.assign(globalThis,prior);}};
}
const result=name=>({data:{total:1,players:[{id:name+'-1234',name,isPublic:false}]}});
test('dashboard submission waits for animated route activation, runs once, retains original input and results across refresh',async()=>{
 const h=await setup();try{h.submit('TeKrop#2217');assert.equal(h.calls.length,0);await h.commit();assert.equal(h.calls.length,1);assert.equal(h.calls[0].query,'TeKrop-2217');assert.equal(document.querySelector('#player-query').value,'TeKrop#2217');h.calls[0].resolve(result('TeKrop'));await flush();assert.match(document.querySelector('#player-results').textContent,/TeKrop/);h.router.refresh();h.router.refreshLanguage();await flush();assert.equal(h.calls.length,1);assert.equal(document.querySelector('#player-query').value,'TeKrop#2217');assert.match(document.querySelector('#player-results').textContent,/TeKrop/);}finally{h.close();}
});
test('latest submission wins before activation and late previous results cannot overwrite direct search',async()=>{
 const h=await setup();try{h.submit('First');h.submit('Second');await h.commit();assert.deepEqual(h.calls.map(c=>c.query),['Second']);document.querySelector('#player-query').value='\uD55C\uAE00';document.querySelector('#player-search-form').dispatchEvent(new window.Event('submit',{cancelable:true}));assert.deepEqual(h.calls.map(c=>c.query),['Second','\uD55C\uAE00']);h.calls[1].resolve(result('\uD55C\uAE00'));await flush();h.calls[0].resolve(result('Second'));await flush();assert.match(document.querySelector('#player-results').textContent,/\uD55C\uAE00/);assert(!document.querySelector('#player-results').textContent.includes('Second'));}finally{h.close();}
});
test('empty submit does not navigate, canceled navigation cannot replay a pending search',async()=>{
 const h=await setup();try{h.submit('  ');assert.equal(h.calls.length,0);assert.equal(location.hash,'#/dashboard');h.submit('Canceled');location.hash='#/tiers';window.dispatchEvent(new window.HashChangeEvent('hashchange'));await h.commit();assert.equal(h.calls.length,0);location.hash='#/player-search';window.dispatchEvent(new window.HashChangeEvent('hashchange'));await h.commit();assert.equal(h.calls.length,0);assert.equal(document.querySelector('#player-query').value,'');}finally{h.close();}
});

test('immediate activation uses the same one-shot handoff and preserves empty/error UI',async()=>{
 const h=await setup({motion:false});try{h.submit('Nobody');assert.equal(h.calls.length,1);assert.equal(document.querySelector('#player-search-status').dataset.state,'loading');h.calls[0].resolve({data:{total:0,players:[]}});await flush();assert.equal(document.querySelector('#player-search-status').dataset.state,'ready');assert.equal(document.querySelector('.player-search-empty').hidden,false);h.submit('Unavailable');assert.equal(h.calls.length,2);h.calls[1].reject(new Error('offline fixture'));await flush();assert.equal(document.querySelector('#player-search-status').dataset.state,'error');assert.equal(document.querySelector('#player-query').value,'Unavailable');h.router.refresh();assert.equal(h.calls.length,2);}finally{h.close();}
});
