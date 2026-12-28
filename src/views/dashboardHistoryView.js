import {attachDashboardInteraction} from './dashboardChartInteraction.js';
import {dashboardAxis} from '../models/dashboardAxisModel.js';
import {node} from './dom.js';
import {t,formatLocale} from '../i18n/i18n.js';
import {roleName,roleText} from './roleIcon.js';
import {verifiedPatch} from '../models/patchHistoryModel.js';
import {appendChartBand} from './chartBand.js';
const ns='http://www.w3.org/2000/svg';
const svgNode=(tag,attrs={})=>{const e=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
let chartSequence=0;
export function dashboardPlotLayout(width,height){
 const scale=Math.min(width/510,height/220);
 const axis=44/scale;
 return {left:axis+16/scale,right:510-18/scale,axis,scale};
}
function layoutPlot(svg,width,height){
 const {left,right,axis}=dashboardPlotLayout(width,height);
 const map=x=>left+(x-76)*(right-left)/404;
 for(const el of svg.querySelectorAll('circle,line,text')){
  if(el.closest('.dashboard-cursor'))continue;
  if(el.classList.contains('dashboard-axis-value')){el.setAttribute('x',axis);continue;}
  for(const attr of ['x','x1','x2','cx']){
   if(!el.hasAttribute(attr))continue;
   const key='base-'+attr,original=Number(el.getAttribute('data-'+key)??el.getAttribute(attr));
   el.setAttribute('data-'+key,original);el.setAttribute(attr,map(original));
  }
 }
 for(const path of svg.querySelectorAll('.dashboard-line,.chart-line-band path')){
  const d=path.dataset.baseD??path.getAttribute('d');path.dataset.baseD=d;
  path.setAttribute('d',d.replace(/([ML])([\d.]+),/g,(_,command,x)=>command+map(Number(x)).toFixed(2)+','));
 }
}
const dayIndex=day=>Date.parse(day+'T00:00:00Z')/86400000;
// The plot fills its panel, but text stays in CSS pixels rather than stretching
// with the SVG's independent horizontal/vertical scale factors.
export function syncDashboardTextScale(svg,width,height){
 if(!(width>0&&height>0))return;
 layoutPlot(svg,width,height);

 svg.parentElement?.refreshHistorySelection?.();
 for(const text of svg.querySelectorAll('text')){const x=Number(text.getAttribute('x')),y=Number(text.getAttribute('y'));text.setAttribute('transform',`translate(${x} ${y}) scale(${1/Math.min(width/510,height/220)}) translate(${-x} ${-y})`);}
}
const textObserver=typeof ResizeObserver==='undefined'?null:new ResizeObserver(entries=>{for(const {target,contentRect}of entries){if(!target.isConnected){textObserver.unobserve(target);continue;}syncDashboardTextScale(target,contentRect.width,contentRect.height);}});
function roleLegend(data){
 const legend=node('div',undefined,'dashboard-legend'),series=data?.series??[];
 const latestDay=series.flatMap(s=>s.points.map(p=>p.day)).sort().at(-1);
 for(const role of ['tank','damage','support']){
  // Use the common latest observation day; never present an older valid value as current.
  const point=series.find(s=>s.role===role)?.points.findLast(p=>p.day===latestDay);
  const entry=node('span',undefined,'dashboard-'+role),name=roleText(role),value=node('strong',Number.isFinite(point?.value)?point.value.toFixed(2)+'%':t('미제공'));
  entry.dataset.legendRole=role;entry.append(name,value);legend.append(entry);
 }
 return legend;
}
export function historyTitle(role){
 return role==='all'?t('dashboard.history'):t('dashboard.roleHistory',{role:roleName(role)});
}

// Keep the common time and percentage scales mounted across role switches.
export function selectHistoryRole(chart,role){
 if(!chart||chart.dataset.selectedRole===role)return;
 const previousRole=chart.dataset.selectedRole;
 chart.clearHistorySelection?.();
 chart.dataset.selectedRole=role;
 const visible=key=>role==='all'||key===role;
 for(const group of chart.querySelectorAll('[data-trace-role],[data-value-role]')){
  const off=!visible(group.dataset.traceRole??group.dataset.valueRole);
  for(const animation of group.getAnimations?.()??[])animation.cancel();
  group.classList.toggle('is-muted-role',off);
  group.setAttribute('aria-hidden',String(off));
  for(const dot of group.querySelectorAll('circle'))dot.setAttribute('tabindex','-1');
  if(previousRole&&!off&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches&&group.hasAttribute('data-trace-role'))group.animate?.([{opacity:.4,transform:'scaleY(0)'},{opacity:1,transform:'scaleY(1)'}],{duration:420,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'});
 }
 for(const entry of chart.querySelectorAll('[data-legend-role],[data-row-role]'))
  entry.hidden=!visible(entry.dataset.legendRole??entry.dataset.rowRole);
 const tooltip=chart.querySelector('output');
 if(tooltip)tooltip.hidden=true;
 chart.classList.toggle('is-filtered',role!=='all');
 const svg=chart.querySelector('svg');
 if(!svg)return;
 const label=role==='all'?t('dashboard.graphLabel'):historyTitle(role);
 svg.setAttribute('aria-label',label);
 svg.querySelector('title').textContent=label;
 chart.querySelector('caption').textContent=label;
 const bounds=svg.getBoundingClientRect();syncDashboardTextScale(svg,bounds.width||510,bounds.height||220);
 const points=[...svg.querySelectorAll('[data-trace-role]:not(.is-muted-role) circle')];
 const note=chart.querySelector('[data-observation-note]');
 const days=new Set(points.map(p=>p.dataset.day));
 note.hidden=days.size>1;
 note.textContent=!days.size?t('dashboard.historyEmpty'):role==='all'?t('dashboard.singleObservation'):t('dashboard.oneRolePoint');
 const time=Math.max(...points.map(p=>Number(p.dataset.time)).filter(Number.isFinite));
 chart.querySelector('small').textContent=Number.isFinite(time)?t('dashboard.lastObservation',{time:new Date(time).toLocaleString(formatLocale(),{timeZone:'Asia/Seoul'})}):'';
}
export function dashboardHistoryChart(data,role='all'){
 const root=node('div',undefined,'dashboard-history-chart');
 const hasPoint=data?.series?.some(s=>s.points.some(p=>Number.isFinite(p.value)));
 if(!hasPoint){root.append(node('p',t('dashboard.historyEmpty'),'dashboard-empty'),roleLegend(data));if(data?.days===7&&data.hasOlderObservations){const more=node('button',t('dashboard.view30Days'),'secondary-button');more.type='button';more.dataset.dashboardHistoryExpand='';root.append(more);}selectHistoryRole(root,role);return root;}
 const note=node('p',undefined,'dashboard-caption');note.dataset.observationNote='';root.append(note);
 const points=data.series.flatMap(s=>s.points.filter(p=>Number.isFinite(p.value)));
  const observedDays=[...new Set(data.series.flatMap(s=>s.points.map(p=>dayIndex(p.day))))].sort((a,b)=>a-b),minDay=observedDays[0],maxDay=observedDays.at(-1);
 const {min,max,ticks,step}=dashboardAxis(points.map(p=>p.value));
 root.classList.toggle('is-single-observation',minDay===maxDay);
  const now=Date.parse(data.observedUntil)||Date.now(),today=data.days?new Date(now+9*3600000).toISOString().slice(0,10):new Date(maxDay*86400000).toISOString().slice(0,10),rangeEnd=dayIndex(today),rangeStart=rangeEnd-(data.days??Math.max(2,maxDay-minDay+1))+1;
  const x=p=>76+(dayIndex(p.day)-rangeStart)/Math.max(1,rangeEnd-rangeStart)*404,y=p=>175-(p.value-min)/Math.max(.0001,max-min)*145;
 const svg=svgNode('svg',{viewBox:'0 0 510 220',preserveAspectRatio:'xMidYMid meet',role:'img','aria-label':t('dashboard.graphLabel')});
 svg.dataset.axisMin=min;svg.dataset.axisMax=max;svg.dataset.axisStep=step;
 const title=svgNode('title');title.textContent=t('dashboard.graphLabel');svg.append(title);
 for(const value of ticks){const py=175-(value-min)/(max-min)*145;svg.append(svgNode('line',{x1:76,x2:480,y1:py,y2:py,class:'dashboard-gridline'}));const text=svgNode('text',{x:58,y:py+4,'text-anchor':'end',class:'dashboard-axis-value'});text.textContent=value.toFixed(2)+'%';svg.append(text);}
  const axisDays=[...new Set([new Date(rangeStart*86400000).toISOString().slice(0,10),...data.series.flatMap(s=>s.points.map(p=>p.day)),today])].sort();
  const labelDays=axisDays.filter((_,i)=>i===0||i===axisDays.length-1||i%Math.max(1,Math.ceil(axisDays.length/5))===0);
  for(const day of axisDays){const text=svgNode('text',{x:x({day}),y:202,'text-anchor':'middle'});text.dataset.observationDay=day;if(labelDays.includes(day))text.textContent=new Date(day+'T00:00:00Z').toLocaleDateString(formatLocale(),{month:'numeric',day:'numeric',timeZone:'UTC'});svg.append(text);}
 const uid='dashboard-history-'+(++chartSequence),defs=svgNode('defs'),clip=svgNode('clipPath',{id:uid}),rect=svgNode('rect',{x:0,y:0,width:510,height:195});rect.dataset.dashboardReveal='';clip.append(rect);defs.append(clip);
 svg.append(defs);
 const traces=svgNode('g',{'clip-path':`url(#${uid})`});
 const table=node('table'),accessible=node('div',undefined,'sr-only');accessible.append(table);table.append(node('caption',t('dashboard.graphLabel')));
  for(const series of data.series){const group=svgNode('g',{'data-trace-role':series.role,class:'dashboard-'+series.role});let last=null,first=null,d='';const bandSegments=[];for(const p of series.points){if(!Number.isFinite(p.value)){last=null;continue;}if(!first)first=p;const contiguous=last!==null&&p.connectPrevious!==false&&dayIndex(p.day)-dayIndex(last.day)===1;d+=`${contiguous?'L':'M'}${x(p).toFixed(2)},${y(p).toFixed(2)} `;if(contiguous)bandSegments.push([{x:x(last),y:y(last)},{x:x(p),y:y(p)}]);last=p;
    const dot=svgNode('circle',{cx:x(p),cy:y(p),r:3.2,tabindex:-1,role:'img',class:'dashboard-dot dashboard-'+series.role+(p.partial?' dashboard-dot-partial':'')});let hint=`${roleName(series.role)} · ${p.day} · ${p.value.toFixed(2)}% · ${t('dashboard.meanCoverage',{count:p.count,total:p.targetCount??p.count})} · ${p.observedAt??p.day}`;if(p.partial)hint+=' · '+(p.excludedHeroes??[]).join(', ')+' — '+t('미제공');hint+=verifiedPatch(p)?` · ${p.patch}`:t(' · 패치 미확인');if(p.partial){dot.setAttribute('fill-opacity','0.45');dot.setAttribute('stroke-width','2');dot.setAttribute('stroke-dasharray','2 1');}dot.setAttribute('aria-label',hint);dot.dataset.day=p.day;dot.dataset.time=p.time;group.append(dot);
   const row=node('tr');row.dataset.rowRole=series.role;row.append(node('th',roleName(series.role)+' · '+p.day),node('td',p.value.toFixed(2)+'% · '+t('dashboard.meanCoverage',{count:p.count,total:p.targetCount??p.count})));table.append(row);
  }
  if(bandSegments.length)appendChartBand(group,bandSegments,svgNode,`${uid}-${series.role}`);
  const path=svgNode('path',{d,fill:'none',class:'dashboard-line dashboard-'+series.role});group.insertBefore(path,group.querySelector('.dashboard-dot'));const latest=[...group.querySelectorAll('.dashboard-dot')].at(-1);if(latest){latest.classList.add('dashboard-dot-latest');latest.setAttribute('r','3.5');}traces.append(group);
 }
 const rise=svgNode('g',{'data-dashboard-rise':''});rise.append(traces);svg.append(rise);root.append(svg,accessible);textObserver?.observe(svg);
 attachDashboardInteraction(root,svg,data,svgNode);
 root.append(roleLegend(data));
 root.append(node('small'));const spacing=node('small',undefined,'dashboard-caption');spacing.textContent=t('dashboard.observationSpacing');root.append(spacing);selectHistoryRole(root,role);
 return root;
}
export function animateDashboardHistory(root){
 const svg=root?.querySelector('svg');if(svg?.isConnected){textObserver?.observe(svg);const rect=svg.getBoundingClientRect();syncDashboardTextScale(svg,rect.width,rect.height);}
 if(!root?.isConnected||root.closest('[hidden]')||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return ()=>{};
 const animations=[];
 try{const rise=root.querySelector('[data-dashboard-rise]');if(rise?.animate)animations.push(rise.animate([{opacity:.4,transform:'scaleY(0)'},{opacity:1,transform:'scaleY(1)'}],{duration:420,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'}));}catch{}
 return ()=>{animations.forEach(a=>a.cancel());if(svg)textObserver?.unobserve(svg);root.clearHistorySelection?.();};
}
