import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {JSDOM} from 'jsdom';
import {deriveRoleMeans} from '../scripts/derive-role-means.js';
import {createRoleMeanService} from '../src/services/roleMeanService.js';
import {DEFAULT_FILTERS} from '../src/models/statisticsModel.js';
import {createHeroModel,normalizeHeroes} from '../src/models/heroModel.js';
import {createMetaDashboardController} from '../src/controllers/metaDashboardController.js';
import {createCounterService} from '../src/services/counterService.js';
import {dashboardHistoryChart,selectHistoryRole,syncDashboardTextScale,dashboardPlotLayout} from '../src/views/dashboardHistoryView.js';
import {dashboardPlayerSearch} from '../src/views/dashboardPlayerSearch.js';
import {setLanguage} from '../src/i18n/i18n.js';
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const flush=async()=>{for(let i=0;i<6;i++)await new Promise(r=>setImmediate(r));};
test('compact role archive retains real prior means after source retention; corrupt archive cannot be overwritten',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'how-mean-retain-')),output=path.join(dir,'means.json'),directory=path.join(dir,'snapshots');
 try{await fs.cp('public/data/snapshots',directory,{recursive:true});const first=await deriveRoleMeans({directory,output,apply:true});const index=await read(path.join(directory,'index.json'));index.snapshots=index.snapshots.filter(e=>e.file===index.snapshots.at(-1).file);await fs.writeFile(path.join(directory,'index.json'),JSON.stringify(index));const next=await deriveRoleMeans({directory,output,apply:true});assert.equal(next.observations,first.observations);assert.deepEqual(next.archive.observations,first.archive.observations);await fs.writeFile(output,'{}');await assert.rejects(deriveRoleMeans({directory,output,apply:true}));assert.equal(await fs.readFile(output,'utf8'),'{}');}finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('mean history retains both patch windows but explicitly prevents their connection and uses one latest KST observation per day',async()=>{
 const archive=await read('public/data/role-means/observations.json'),heroes=normalizeHeroes(await read('tests/fixtures/overfast-heroes.json'));
 const original=archive.observations.find(r=>r.filters.region==='asia'&&r.filters.division==='diamond_plus');
 archive.observations=['2026-11-18T01:00:00Z','2026-11-19T01:00:00Z','2026-11-19T02:00:00Z'].map((collectedAt,i)=>({...structuredClone(original),collectedAt,observationStart:collectedAt,date:collectedAt.slice(0,10),statisticsWindow:i?'new-window':'old-window'}));
 const service=createRoleMeanService({now:()=>Date.parse('2026-11-20T01:00:00Z'),fetcher:async()=>({ok:true,json:async()=>archive})});
 const history=await service.getHistory(DEFAULT_FILTERS,{days:7,heroes});assert(history.available);for(const series of history.series){assert.equal(series.points.length,2);assert.equal(series.points[1].observedAt,'2026-11-19T02:00:00Z');assert.equal(series.points[1].connectPrevious,false);assert.equal(series.points[0].value,original.roles[series.role].value);}
});
test('graph-only rank guards rapid replies without changing shared filters or requesting current statistics again',async()=>{
 const dom=new JSDOM('<section id="dashboard-page"></section>'),old=globalThis.document;globalThis.document=dom.window.document;let controller;
 try{const model=createHeroModel();Object.assign(model.state,{heroes:normalizeHeroes(await read('tests/fixtures/overfast-heroes.json')),status:'ready',statsStatus:'ready'});let mapCalls=0;const calls=[];
 controller=createMetaDashboardController({model,counterService:createCounterService(),statisticsService:{async getStatistics(filters){mapCalls++;return {filters,records:[]};}},roleMeanService:{getHistory(filters){return new Promise(resolve=>calls.push({filters,resolve}));}}});controller.setActive(true);await flush();assert.equal(calls[0].filters.division,'diamond_plus');
 const select=document.querySelector('#dashboard-history-division');for(const rank of ['master','bronze']){select.value=rank;select.dispatchEvent(new dom.window.Event('change',{bubbles:true}));await flush();}assert.equal(model.state.statsFilters.division,'diamond_plus');assert.equal(mapCalls,1);
 calls[2].resolve({available:false,series:[],days:7,marker:'latest'});await flush();calls[1].resolve({available:false,series:[],days:7,marker:'old'});calls[0].resolve({available:false,series:[],days:7,marker:'older'});await flush();assert.equal(select.value,'bronze');assert(select.selectedOptions[0].textContent.includes('브론즈'));
 }finally{controller?.stop();dom.window.close();globalThis.document=old;}
});
test('chart shows one actual day as dots only, connects actual observations across incompatible windows, exposes keyboard collection timestamps',()=>{
 const dom=new JSDOM('<main></main>'),old=globalThis.document;globalThis.document=dom.window.document;
 try{const point={day:'2026-11-19',time:Date.parse('2026-11-19T01:00:00Z'),observedAt:'2026-11-19T01:00:00Z',value:52.1234,count:15,targetCount:15};const single=dashboardHistoryChart({available:false,series:[{role:'tank',points:[point]}]});assert.equal(single.querySelectorAll('svg[tabindex="0"]').length,1);assert(single.querySelector('circle').getAttribute('aria-label').includes('52.12%'));assert(!single.querySelector('path').getAttribute('d').includes('L'));
 const multi=dashboardHistoryChart({available:true,series:[{role:'tank',points:[{...point,day:'2026-11-18'}, {...point,connectPrevious:false}]}]});assert.equal((multi.querySelector('path').getAttribute('d').match(/M/g)??[]).length,1);assert.match(multi.querySelector('path').getAttribute('d'),/L/);
 }finally{dom.window.close();globalThis.document=old;}
});
test('dashboard search reuses validation, preserves draft on translations, sends raw BattleTag once and ignores whitespace',()=>{
 const dom=new JSDOM('<main></main>'),old=globalThis.document;globalThis.document=dom.window.document;
 try{const search=dashboardPlayerSearch();document.querySelector('main').append(search.form);const input=search.form.querySelector('input'),sent=[];document.addEventListener('how:playersearch',e=>sent.push(e.detail.query));input.value='  \t ';search.form.dispatchEvent(new dom.window.Event('submit',{cancelable:true}));assert.deepEqual(sent,[]);input.value='TeKrop#2217';for(const lang of ['en','ja','ko']){setLanguage(lang);search.translate();assert.equal(input.value,'TeKrop#2217');}search.form.dispatchEvent(new dom.window.Event('submit',{cancelable:true}));assert.deepEqual(sent,['TeKrop#2217']);input.value='<script>';input.reportValidity=()=>true;search.form.dispatchEvent(new dom.window.Event('submit',{cancelable:true}));assert.equal(sent.length,1);
 }finally{setLanguage('ko');dom.window.close();globalThis.document=old;}
});

test('dashboard return accepts its pending exact-cohort history; touch focus does not latch pause and keyboard focus still pauses',async()=>{
 const dom=new JSDOM('<section id="dashboard-page"></section>',{pretendToBeVisual:true}),old=globalThis.document;globalThis.document=dom.window.document;let controller;const oldNow=Date.now;let clock=Date.parse('2026-11-21T01:00:00Z');Date.now=()=>clock;
 try{const model=createHeroModel(),heroes=normalizeHeroes(await read('tests/fixtures/overfast-heroes.json'));Object.assign(model.state,{heroes,status:'ready',statsStatus:'ready',statistics:{filters:DEFAULT_FILTERS,records:heroes.map(h=>({hero:h.key,winRate:50,pickRate:8,banRate:1}))}});
 let release,calls=0;const gate=new Promise(resolve=>release=resolve),archive=await read('public/data/role-means/observations.json'),real=createRoleMeanService({now:()=>Date.parse('2026-11-21T01:00:00Z'),fetcher:async()=>({ok:true,json:async()=>archive})});
 controller=createMetaDashboardController({model,counterService:createCounterService(),statisticsService:{async getStatistics(filters){return {filters,records:[]};}},roleMeanService:{async getHistory(filters,options){calls++;await gate;return real.getHistory(filters,options);}}});controller.setActive(true);await flush();controller.setActive(false);controller.setActive(true);release();await flush();assert.equal(calls,1);assert(document.querySelectorAll('.dashboard-dot').length>=3);
 const plot=document.querySelector('.dashboard-history-chart svg');
 // The segmented motion overlay is a sibling of the active button.
 document.querySelector('.dashboard-role-filters').append(document.createElement('span'));
 for(const [role,title] of [['tank','돌격'],['damage','공격'],['support','지원'],['all','역할별']]){
  document.querySelector('[data-dashboard-role='+role+']').click();
  assert.equal(document.querySelector('#dashboard-history h2').textContent,title+' 영웅 평균 승률 추이');
  assert.equal(document.querySelector('.dashboard-history-chart svg'),plot);
  assert.equal(plot.querySelectorAll('g[data-trace-role]:not(.is-muted-role)').length,role==='all'?3:1);
  assert.equal(document.querySelectorAll('[data-legend-role]:not([hidden])').length,role==='all'?3:1);
  assert.equal(calls,1);
 }
 clock+=600001;controller.refresh();assert.equal(document.querySelector('.dashboard-history-chart svg'),plot);await flush();assert.equal(calls,2);assert.equal(document.querySelector('.dashboard-history-chart svg'),plot);
 const root=document.querySelector('#dashboard-page'),area=root.querySelector('.dashboard-highlights'),play=root.querySelector('[data-dashboard-cycle]');area.dispatchEvent(new dom.window.Event('pointerenter'));assert(root.classList.contains('dashboard-motion-paused'));
 const touch=new dom.window.Event('pointerdown',{bubbles:true});Object.defineProperty(touch,'pointerType',{value:'touch'});play.dispatchEvent(touch);play.focus();assert(!root.classList.contains('dashboard-motion-paused'));document.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Tab',bubbles:true}));assert(root.classList.contains('dashboard-motion-paused'));
 }finally{Date.now=oldNow;controller?.stop();dom.window.close();globalThis.document=old;}
});

test('role history omits missing attack observations and updates the selected series in place',()=>{
 const dom=new JSDOM(),old=globalThis.document;globalThis.document=dom.window.document;
 try{
  const series=['tank','damage','support'].map(role=>({role,points:(role==='damage'?[null,49]:[51,52]).map((value,i)=>({day:'2026-12-1'+i,value,time:i,count:24}))}));
  const chart=dashboardHistoryChart({series,available:true},'damage');
  assert.equal(chart.querySelectorAll('.dashboard-dot.dashboard-damage').length,1);
  assert.doesNotMatch(chart.querySelector('.dashboard-line.dashboard-damage').getAttribute('d'),/L/);
  assert.equal(chart.querySelector('[data-observation-note]').hidden,false);
  assert.equal(chart.querySelector('[data-legend-role=damage] strong').textContent,'49.00%');
  selectHistoryRole(chart,'tank');
  assert.equal(chart.querySelector('[data-observation-note]').hidden,true);
  assert.equal(chart.querySelector('.dashboard-dot.dashboard-damage').getAttribute('tabindex'),'-1');
  series[1].points.unshift({day:'2026-12-09',value:48,time:0,count:24});
  assert.equal(dashboardHistoryChart({series},'damage').querySelectorAll('.dashboard-dot.dashboard-damage').length,2);
  assert.match(dashboardHistoryChart({series},'damage').querySelector('.dashboard-line.dashboard-damage').getAttribute('d'),/L/);
  series[1].points[1].value=48;
  assert.match(dashboardHistoryChart({series},'damage').querySelector('.dashboard-line.dashboard-damage').getAttribute('d'),/L/);
 }finally{dom.window.close();globalThis.document=old;}
});

test('one shared cursor exposes all latest role values without permanent numeric clutter',()=>{
 const dom=new JSDOM(),old=globalThis.document;globalThis.document=dom.window.document;
 try{const series=['tank','damage','support'].map((role,i)=>({role,points:[{day:'2026-12-07',value:48.7+i*.1,time:1,count:10},{day:'2026-12-13',value:48.6+i*.1,time:2,count:10}]}));const chart=dashboardHistoryChart({series}),svg=chart.querySelector('svg');assert.equal(chart.querySelectorAll('.dashboard-point-value').length,0);assert.equal(chart.querySelectorAll('.dashboard-history-area').length,3);assert.equal(chart.querySelectorAll('.dashboard-dot-latest').length,3);assert.equal(chart.querySelectorAll('stop').length,12);for(const group of chart.querySelectorAll('[data-trace-role]')){const [area,line]=group.querySelectorAll('path');assert(area.classList.contains('dashboard-history-area'));assert(line.classList.contains('dashboard-line'));assert.match(area.getAttribute('d'),/Z$/);assert.equal(area.getAttribute('stroke'),'none');assert.equal(area.hasAttribute('mask'),false);assert.equal(area.getAttribute('d').match(/[-\d.]+,[-\d.]+/g)[0],line.getAttribute('d').match(/[-\d.]+,[-\d.]+/g)[0]);assert.equal(area.getAttribute('d').match(/[-\d.]+,[-\d.]+/g)[1],line.getAttribute('d').match(/[-\d.]+,[-\d.]+/g)[1]);const gradient=svg.querySelector('#'+area.getAttribute('fill').slice(5,-1));assert.deepEqual([...gradient.querySelectorAll('stop')].map(stop=>stop.getAttribute('stop-opacity')),['.18','.10','.03','0']);assert.equal(group.querySelector('.dashboard-dot-latest').dataset.day,'2026-12-13');}svg.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'End'}));assert.equal(chart.querySelector('output').hidden,false);assert.equal(chart.querySelectorAll('.dashboard-tooltip-row').length,3);assert.equal(chart.querySelectorAll('.dashboard-dot.is-selected').length,3);assert(chart.querySelector('output').textContent.includes('48.60%'));assert.equal(chart.dataset.selectedDay,'2026-12-13');}finally{globalThis.document=old;dom.window.close();}
});

test('irregular observation dates have equal horizontal spacing and retain actual day labels',()=>{
 const dom=new JSDOM(),old=globalThis.document;globalThis.document=dom.window.document;
 try{const days=['2026-12-07','2026-12-08','2026-12-09','2026-12-13'];const chart=dashboardHistoryChart({series:[{role:'damage',points:days.map((day,i)=>({day,value:49+i*.1,time:i,count:10}))}]});const dots=[...chart.querySelectorAll('.dashboard-dot')];assert.deepEqual(dots.map(d=>d.dataset.day),days);const xs=dots.map(d=>Number(d.getAttribute('cx')));assert.equal(xs[0],dashboardPlotLayout(510,220).left);assert.equal(xs.at(-1),dashboardPlotLayout(510,220).right);for(let i=2;i<xs.length;i++)assert(Math.abs((xs[i]-xs[i-1])-(xs[1]-xs[0]))<1e-8);}
 finally{globalThis.document=old;dom.window.close();}
});

test('axis gutter and all six actual date labels survive mobile and desktop resizing',()=>{
 const dom=new JSDOM(),old=globalThis.document;globalThis.document=dom.window.document;
 try{const series=['tank','damage','support'].map((role,i)=>({role,points:[13,14,15,16,17,18].map(d=>({day:'2026-12-'+d,value:50+i*.1,time:d,count:10}))}));for(const width of [280,350,600,1200]){const chart=dashboardHistoryChart({series}),svg=chart.querySelector('svg');syncDashboardTextScale(svg,width,width*220/510);assert.equal(svg.querySelectorAll('[data-observation-day]').length,6);assert(svg.querySelector('[data-observation-day="2026-12-17"]'));const axis=Number(svg.querySelector('.dashboard-axis-value').getAttribute('x')),first=Number(svg.querySelector('.dashboard-dot').getAttribute('cx'));assert((first-axis)*width/510>=15.9);svg.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Home'}));assert.equal(chart.querySelectorAll('.dashboard-dot.is-selected').length,3);assert(Number.parseFloat(chart.querySelector('output').style.left)>=0);}}finally{globalThis.document=old;dom.window.close();}
});

test('thirty-day input keeps at most six real observation days without changing source points',()=>{
 const dom=new JSDOM(),old=globalThis.document;globalThis.document=dom.window.document;
 try{const series=['tank','damage','support'].map(role=>({role,points:Array.from({length:30},(_,d)=>({day:'2026-11-'+String(d+1).padStart(2,'0'),value:50,time:d,count:10}))})),before=JSON.stringify(series),chart=dashboardHistoryChart({series});assert.equal(chart.querySelectorAll('[data-observation-day]').length,6);assert.equal(chart.querySelectorAll('.dashboard-dot').length,18);chart.querySelector('svg').dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Home'}));assert.equal(chart.dataset.selectedDay,'2026-11-25');assert.equal(JSON.stringify(series),before);}finally{globalThis.document=old;dom.window.close();}
});
