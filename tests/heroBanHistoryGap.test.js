import test from 'node:test';
import assert from 'node:assert/strict';
import {buildPickHistory,withCurrentPickHistory} from '../src/models/pickHistoryModel.js';
import {derivedProvenance} from '../src/models/statisticsProvenance.js';
import {JSDOM} from 'jsdom';
import {renderPickHistory} from '../src/views/pickHistoryView.js';

const filters={platform:'pc',gamemode:'competitive',region:'asia',division:'diamond_plus',map:'all'};
const collectedAt=day=>`2026-12-${day}T10:00:00.000Z`;
const observation=(day,banRate,division='diamond_plus')=>({
  source:'OverFast API',filters:{...filters,division},collectedAt:collectedAt(day),
  provenance:derivedProvenance({...filters,division}),statisticsWindow:'unverified-patch-window',
  records:[{hero:'shion',winRate:50,pickRate:10,...(banRate===undefined?{}:{banRate})}],
});

test('ban history preserves real zero and connects compatible endpoints without inventing middle points',()=>{
  const history=buildPickHistory([observation('04',.3),observation('07',undefined),observation('08',null),observation('15',0),observation('16',9.4),observation('17',9.4),observation('18',99,'master_plus')],'shion',filters,{days:30,now:Date.parse(collectedAt('22')),metric:'banRate'});
  assert.deepEqual(history.points.map(p=>[p.collectedAt,p.value]),[[collectedAt('04'),.3],[collectedAt('15'),0],[collectedAt('16'),9.4],[collectedAt('17'),9.4]]);
  assert.deepEqual(history.segments.map(([a,b])=>[a.collectedAt,b.collectedAt]),[[collectedAt('04'),collectedAt('15')],[collectedAt('15'),collectedAt('16')],[collectedAt('16'),collectedAt('17')]]);
  assert.equal(history.connections[0].missingRateObservations,2);
  assert.equal(history.observations.length,6);
});

test('the visible line and area bridge only observed endpoints and label the unavailable source interval',()=>{
  const result=buildPickHistory([observation('04',.3),observation('07',null),observation('15',9.4),observation('16',9.4),observation('17',9.4)],'shion',filters,{days:30,now:Date.parse(collectedAt('22')),metric:'banRate'});
  const dom=new JSDOM('<body/>'),previous=globalThis.document;globalThis.document=dom.window.document;
  try{const chart=renderPickHistory({status:'ready',days:30,metric:'banRate',result},filters);assert.equal(chart.querySelectorAll('.history-segment,.history-comparison').length,3);assert.equal(chart.querySelectorAll('.history-area').length,3);assert.equal(chart.querySelectorAll('.history-point').length,4);assert.equal(chart.querySelectorAll('.history-point[data-resume=true]').length,0);const bridge=chart.querySelector('[data-missing-rate-count="1"]');assert(bridge);assert.match(bridge.querySelector('title').textContent,/실제 관측점/);assert.equal(chart.querySelector('.history-gap-note'),null);}finally{globalThis.document=previous;dom.window.close();}
});

test('December observed win, pick and ban rates retain their own dates and live status',()=>{
  const stored=[observation('04',0.3333333333333333),observation('07',undefined),observation('15',9.433333333333334)];
  stored[0].records[0].winRate=49.4;stored[0].records[0].pickRate=12;
  stored[1].records[0].winRate=49.5;stored[1].records[0].pickRate=11.9;
  stored[2].records[0].winRate=54.23333333333333;stored[2].records[0].pickRate=29.833333333333332;
  const current={...observation('22',9.4),fetchedAt:collectedAt('22'),records:[{hero:'shion',winRate:54.2,pickRate:29.8,banRate:9.4}]};
  for(const [metric,expected] of [['winRate',[49.4,49.5,54.23333333333333,54.2]],['pickRate',[12,11.9,29.833333333333332,29.8]],['banRate',[0.3333333333333333,9.433333333333334,9.4]]]){
    const base=buildPickHistory(stored,'shion',filters,{days:30,now:Date.parse(collectedAt('22')),metric});
    const updated=withCurrentPickHistory({status:'ready',result:base},current,'shion',filters,metric).result;
    assert.deepEqual(updated.points.map(p=>p.value),expected);
    assert.equal(updated.points.at(-1).stored,false);
    assert.equal(updated.points.at(-1).current,true);
  }
});

test('window, provenance, cohort and same-time conflicts cannot manufacture ban-rate links',()=>{
  const baseline=observation('04',0),missing=observation('07',null),valid=observation('15',9.4);
  const wrongCohort=observation('16',8,'master_plus');
  const differentWindow={...observation('17',9.4),statisticsWindow:'since-patch-start'};
  const differentProvenance={...observation('18',9.4),provenance:{...derivedProvenance(filters),version:'other-version'}};
  const conflicting={...observation('15',8.2)};
  const history=buildPickHistory([baseline,missing,valid,wrongCohort,differentWindow,differentProvenance,conflicting],'shion',filters,{days:30,now:Date.parse(collectedAt('22')),metric:'banRate'});
  assert.equal(history.points.some(p=>p.time===Date.parse(collectedAt('15'))),false);
  assert.equal(history.points.some(p=>p.time===Date.parse(collectedAt('16'))),false);
  assert.equal(history.points.find(p=>p.time===Date.parse(collectedAt('04')))?.value,0);
  assert.equal(history.segments.length,0);
  assert.equal(history.comparisonSegments.length,0);
  assert(history.warnings.length>0);
});

test('an incompatible missing observation still blocks a visual bridge',()=>{
  const first=observation('04',0.3),middle={...observation('07',null),statisticsWindow:'since-patch-start'},last=observation('15',9.4);
  const history=buildPickHistory([first,middle,last],'shion',filters,{days:30,now:Date.parse(collectedAt('22')),metric:'banRate'});
  assert.deepEqual(history.points.map(point=>point.value),[0.3,9.4]);
  assert.equal(history.segments.length,0);
});
