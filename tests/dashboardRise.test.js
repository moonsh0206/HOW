import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {dashboardHistoryChart,animateDashboardHistory} from '../src/views/dashboardHistoryView.js';
test('tight chart uses real two-decimal values and moves line, points, gradient and labels together with stable axes',()=>{
 const dom=new JSDOM('<body/>'),old=globalThis.document,media=globalThis.matchMedia;globalThis.document=dom.window.document;globalThis.matchMedia=()=>({matches:false});
 try{const chart=dashboardHistoryChart({series:['tank','damage','support'].map((role,i)=>({role,points:[0,1,2].map(n=>({day:'2026-12-'+(14+n),time:n,value:49.31+i*.01+n*.003,count:5}))}))});document.body.append(chart);
  const svg=chart.querySelector('svg');assert.equal(Number(svg.dataset.axisStep),.05);assert(Number(svg.dataset.axisMax)-Number(svg.dataset.axisMin)<.2);
  assert([...chart.querySelectorAll('.dashboard-point-value,.dashboard-axis-value')].every(t=>/^\d+\.\d{2}%$/.test(t.textContent)));
  const rise=chart.querySelector('[data-dashboard-rise]');for(const selector of ['.dashboard-line','.dashboard-dot','.dashboard-history-area','.dashboard-point-value'])assert(rise.querySelector(selector));assert.equal(rise.querySelector('.dashboard-axis-value'),null);
  let calls=0,cancelled=0;rise.animate=(frames,options)=>{calls++;assert.equal(frames[0].transform,'translateY(18px)');assert.equal(frames.at(-1).transform,'translateY(0)');assert.equal(options.fill,'backwards');return {cancel(){cancelled++;}};};
  const cancel=animateDashboardHistory(chart);assert.equal(calls,1);cancel();assert.equal(cancelled,1);globalThis.matchMedia=()=>({matches:true});animateDashboardHistory(chart);assert.equal(calls,1);
 }finally{globalThis.document=old;globalThis.matchMedia=media;dom.window.close();}
});
