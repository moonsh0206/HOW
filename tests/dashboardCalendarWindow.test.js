import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {kstCalendarStart} from '../src/models/kstCalendarWindow.js';
import {dashboardHistoryDisplay} from '../src/models/dashboardHistoryDisplay.js';
import {dashboardHistoryChart,selectHistoryRole} from '../src/views/dashboardHistoryView.js';

test('seven and thirty days start at midnight KST and retain equal daily observations',()=>{
 const now=Date.parse('2026-12-23T09:00:00Z');
 assert.equal(new Date(kstCalendarStart(now,7)).toISOString(),'2026-12-16T15:00:00.000Z');
 assert.equal(new Date(kstCalendarStart(now,30)).toISOString(),'2026-11-23T15:00:00.000Z');
 const days=Array.from({length:8},(_,i)=>16+i);
 const series=[{role:'damage',points:days.map(d=>({day:`2026-12-${d}`,time:Date.parse(`2026-12-${d}T01:00:00Z`),value:49.25,connectPrevious:true}))}];
 const shown=dashboardHistoryDisplay({series},null,[],{}, {days:7,now});
 assert.deepEqual(shown.series[0].points.map(p=>p.day),days.slice(1).map(d=>`2026-12-${d}`));
});

test('chart exposes native labels without browser title and filters its own tooltip',()=>{
 const dom=new JSDOM(),old=globalThis.document;globalThis.document=dom.window.document;
 try{
  const day='2026-12-23',series=['tank','damage','support'].map((role,i)=>({role,points:[{day,value:48+i,time:1,connectPrevious:false}]}));
  const chart=dashboardHistoryChart({series,days:7,observedUntil:'2026-12-23T09:00:00Z'}),svg=chart.querySelector('svg');
  assert.equal(svg.querySelectorAll('circle title').length,0);
  selectHistoryRole(chart,'damage');svg.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'End'}));
  assert.equal(chart.querySelectorAll('.dashboard-tooltip-row').length,1);
  assert.equal(chart.querySelectorAll('.dashboard-dot.is-selected').length,1);
  assert(chart.querySelector('output').textContent.includes('49.00%'));
  selectHistoryRole(chart,'all');svg.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'End'}));
  assert.equal(chart.querySelectorAll('.dashboard-tooltip-row').length,3);
 }finally{globalThis.document=old;dom.window.close();}
});

test('missing calendar days remain empty and cannot be bridged by a value line',()=>{
 const dom=new JSDOM(),old=globalThis.document;globalThis.document=dom.window.document;
 try{
  const points=['2026-12-21','2026-12-24'].map((day,i)=>({day,value:49+i,time:i,connectPrevious:true}));
  const chart=dashboardHistoryChart({series:[{role:'tank',points}],days:7,observedUntil:'2026-12-24T10:00:00Z'});
  const line=chart.querySelector('.dashboard-line');assert.equal((line.getAttribute('d').match(/M/g)??[]).length,2);
  assert.equal(chart.querySelectorAll('.chart-line-band path').length,0);
  assert.deepEqual([...chart.querySelectorAll('.dashboard-dot')].map(p=>p.dataset.day),['2026-12-21','2026-12-24']);
 }finally{globalThis.document=old;dom.window.close();}
});
