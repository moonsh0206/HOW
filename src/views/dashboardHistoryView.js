import {attachDashboardInteraction} from './dashboardChartInteraction.js';
import {dashboardAxis} from '../models/dashboardAxisModel.js';
import {node} from './dom.js';
import {t,formatLocale} from '../i18n/i18n.js';
import {roleName,roleText} from './roleIcon.js';
import {verifiedPatch} from '../models/patchHistoryModel.js';
const ns='http://www.w3.org/2000/svg';
const svgNode=(tag,attrs={})=>{const e=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
let chartSequence=0;
function areaGradientGeometry(ax,ay,bx,by){
 const slope=(by-ay)/(bx-ax),depth=Math.max(1,175-(ay+by)/2)/(1+slope*slope);
 return {x1:ax,y1:ay,x2:ax-slope*depth,y2:ay+depth};
}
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
 for(const path of svg.querySelectorAll('.dashboard-line,.dashboard-history-area')){
  const d=path.dataset.baseD??path.getAttribute('d');path.dataset.baseD=d;
  path.setAttribute('d',d.replace(/([ML])([\d.]+),/g,(_,command,x)=>command+map(Number(x)).toFixed(2)+','));
 }
 for(const gradient of svg.querySelectorAll('linearGradient[data-area-ax]')){
  const {areaAx,areaAy,areaBx,areaBy}=gradient.dataset;
  const geometry=areaGradientGeometry(map(Number(areaAx)),Number(areaAy),map(Number(areaBx)),Number(areaBy));
  for(const [key,value]of Object.entries(geometry))gradient.setAttribute(key,value);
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
 chart.clearHistorySelection?.();
 chart.dataset.selectedRole=role;
 const visible=key=>role==='all'||key===role;
 for(const group of chart.querySelectorAll('[data-trace-role],[data-value-role]')){
  const off=!visible(group.dataset.traceRole??group.dataset.valueRole);
  group.classList.toggle('is-muted-role',off);
  group.setAttribute('aria-hidden',String(off));
  for(const dot of group.querySelectorAll('circle'))dot.setAttribute('tabindex','-1');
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
 const selectedDays=new Set((data?.series??[]).flatMap(s=>s.points.map(p=>p.day)).sort().filter((d,i,a)=>i===a.indexOf(d)).slice(-6));
 if(data?.series)data={...data,series:data.series.map(s=>({...s,points:s.points.filter(p=>selectedDays.has(p.day))}))};
 const root=node('div',undefined,'dashboard-history-chart');
 const hasPoint=data?.series?.some(s=>s.points.some(p=>Number.isFinite(p.value)));
 if(!hasPoint){root.append(node('p',t('dashboard.historyEmpty'),'dashboard-empty'),roleLegend(data));if(data?.days===7&&data.hasOlderObservations){const more=node('button',t('dashboard.view30Days'),'secondary-button');more.type='button';more.dataset.dashboardHistoryExpand='';root.append(more);}selectHistoryRole(root,role);return root;}
 const note=node('p',undefined,'dashboard-caption');note.dataset.observationNote='';root.append(note);
 const points=data.series.flatMap(s=>s.points.filter(p=>Number.isFinite(p.value)));
 const observedDays=[...new Set(data.series.flatMap(s=>s.points.map(p=>dayIndex(p.day))))].sort((a,b)=>a-b),minDay=observedDays[0],maxDay=observedDays.at(-1);
 const {min,max,ticks,step}=dashboardAxis(points.map(p=>p.value));
 root.classList.toggle('is-single-observation',minDay===maxDay);
 // Equal spacing is by actual observation day, not elapsed calendar time.
 const x=p=>{if(observedDays.length===1)return 278;const day=dayIndex(p.day);const next=observedDays.findIndex(d=>d>=day);if(next<=0)return next===0?76:480;const before=observedDays[next-1],after=observedDays[next];return 76+(next-1+(day-before)/(after-before))*404/(observedDays.length-1);},y=p=>175-(p.value-min)/Math.max(.0001,max-min)*145;
 const svg=svgNode('svg',{viewBox:'0 0 510 220',preserveAspectRatio:'xMidYMid meet',role:'img','aria-label':t('dashboard.graphLabel')});
 svg.dataset.axisMin=min;svg.dataset.axisMax=max;svg.dataset.axisStep=step;
 const title=svgNode('title');title.textContent=t('dashboard.graphLabel');svg.append(title);
 for(const value of ticks){const py=175-(value-min)/(max-min)*145;svg.append(svgNode('line',{x1:76,x2:480,y1:py,y2:py,class:'dashboard-gridline'}));const text=svgNode('text',{x:58,y:py+4,'text-anchor':'end',class:'dashboard-axis-value'});text.textContent=value.toFixed(2)+'%';svg.append(text);}
 for(const day of [...new Set(data.series.flatMap(s=>s.points.map(p=>p.day)))].sort()){const text=svgNode('text',{x:x({day}),y:202,'text-anchor':'middle'});text.dataset.observationDay=day;text.textContent=new Date(day+'T00:00:00Z').toLocaleDateString(formatLocale(),{month:'numeric',day:'numeric',timeZone:'UTC'});svg.append(text);}
 const uid='dashboard-history-'+(++chartSequence),defs=svgNode('defs'),clip=svgNode('clipPath',{id:uid}),rect=svgNode('rect',{x:0,y:0,width:510,height:195});rect.dataset.dashboardReveal='';clip.append(rect);defs.append(clip);svg.append(defs);
 const traces=svgNode('g',{'clip-path':`url(#${uid})`});
 const table=node('table'),accessible=node('div',undefined,'sr-only');accessible.append(table);table.append(node('caption',t('dashboard.graphLabel')));
 for(const series of data.series){const group=svgNode('g',{'data-trace-role':series.role});let last=null,first=null,d='';const validPoints=[];for(const p of series.points){if(!Number.isFinite(p.value))continue;if(!first)first=p;const contiguous=last!==null;d+=`${contiguous?'L':'M'}${x(p).toFixed(2)},${y(p).toFixed(2)} `;last=p;validPoints.push(p);
   const dot=svgNode('circle',{cx:x(p),cy:y(p),r:3.2,tabindex:-1,role:'img',class:'dashboard-dot dashboard-'+series.role+(p.partial?' dashboard-dot-partial':'')});const hint=svgNode('title');hint.textContent=`${roleName(series.role)} · ${p.day} · ${p.value.toFixed(2)}% · ${t('dashboard.meanCoverage',{count:p.count,total:p.targetCount??p.count})} · ${p.observedAt??p.day}`;if(p.partial)hint.textContent+=' · '+(p.excludedHeroes??[]).join(', ')+' — '+t('미제공');hint.textContent+=verifiedPatch(p)?` · ${p.patch}`:t(' · 패치 미확인');if(p.partial){dot.setAttribute('fill-opacity','0.45');dot.setAttribute('stroke-width','2');dot.setAttribute('stroke-dasharray','2 1');}dot.setAttribute('aria-label',hint.textContent);dot.append(hint);dot.dataset.day=p.day;dot.dataset.time=p.time;group.append(dot);
   const row=node('tr');row.dataset.rowRole=series.role;row.append(node('th',roleName(series.role)+' · '+p.day),node('td',p.value.toFixed(2)+'% · '+t('dashboard.meanCoverage',{count:p.count,total:p.targetCount??p.count})));table.append(row);
  }
  if(first&&last&&first!==last){
   const colors={tank:'#55A8F6',damage:'#F2A448',support:'#57C4A3'};
   for(let i=1;i<validPoints.length;i++){
    const a=validPoints[i-1],b=validPoints[i],ax=x(a),bx=x(b),ay=y(a),by=y(b);
    // A gradient normal to this line is equally strong directly below both
    // vertices; a single chart-wide vertical gradient faded the low ends.
    const gradientId=`${uid}-${series.role}-area-${i}`;
    const gradient=svgNode('linearGradient',{id:gradientId,...areaGradientGeometry(ax,ay,bx,by),gradientUnits:'userSpaceOnUse','data-area-ax':ax,'data-area-ay':ay,'data-area-bx':bx,'data-area-by':by});
    for(const [offset,opacity]of [['0%','.18'],['25%','.10'],['60%','.03'],['100%','0']])gradient.append(svgNode('stop',{offset,'stop-color':colors[series.role],'stop-opacity':opacity}));defs.append(gradient);
    const area=svgNode('path',{d:`M${ax.toFixed(2)},${ay.toFixed(2)} L${bx.toFixed(2)},${by.toFixed(2)} L${bx.toFixed(2)},175 L${ax.toFixed(2)},175 Z`,fill:`url(#${gradientId})`,stroke:'none',class:'dashboard-history-area dashboard-'+series.role});group.prepend(area);
   }
  }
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
 try{const rise=root.querySelector('[data-dashboard-rise]');if(rise?.animate)animations.push(rise.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}],{duration:580,easing:'cubic-bezier(0.22, 1, 0.36, 1)',fill:'backwards'}));}catch{}
 return ()=>{animations.forEach(a=>a.cancel());if(svg)textObserver?.unobserve(svg);root.clearHistorySelection?.();};
}
