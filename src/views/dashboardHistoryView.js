import {node} from './dom.js';
import {t,formatLocale} from '../i18n/i18n.js';
import {roleName,roleText} from './roleIcon.js';
import {PATCH_CATALOG} from '../data/patchCatalog.js';
import {verifiedPatch} from '../models/patchHistoryModel.js';
const ns='http://www.w3.org/2000/svg';
const svgNode=(tag,attrs={})=>{const e=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
let chartSequence=0;
const roleColors={tank:'#55A8F6',damage:'#F2A448',support:'#57C4A3'};
export function dashboardPlotLayout(width,height){
 const scale=Math.min(width/510,height/220);
 const axis=Math.max(58,40/scale);
 return {left:axis+40/scale,right:510-30/scale,axis,scale};
}
function layoutPlot(svg,width,height){
 const {left,right,axis}=dashboardPlotLayout(width,height);
 const map=x=>left+(x-76)*(right-left)/404;
 for(const el of svg.querySelectorAll('circle,line,text')){
  if(el.classList.contains('dashboard-axis-value')){el.setAttribute('x',axis);continue;}
  for(const attr of ['x','x1','x2','cx']){
   if(!el.hasAttribute(attr))continue;
   const key='base-'+attr,original=Number(el.getAttribute('data-'+key)??el.getAttribute(attr));
   el.setAttribute('data-'+key,original);el.setAttribute(attr,map(original));
  }
  if(el.matches('.dashboard-point-value')){
   const original=Number(el.dataset.basePointX??el.dataset.x);el.dataset.basePointX=original;el.dataset.x=map(original);
  }
 }
 for(const path of svg.querySelectorAll('.dashboard-line')){
  const d=path.dataset.baseD??path.getAttribute('d');path.dataset.baseD=d;
  path.setAttribute('d',d.replace(/([ML])([\d.]+),/g,(_,command,x)=>command+map(Number(x)).toFixed(2)+','));
 }
 for(const area of svg.querySelectorAll('.dashboard-history-area')){
  const points=area.dataset.basePoints??area.getAttribute('points');area.dataset.basePoints=points;
  area.setAttribute('points',points.split(' ').map(pair=>{const [x,y]=pair.split(',');return map(Number(x))+','+y;}).join(' '));
 }
}
function layoutValues(svg,width,height){
 const scale=Math.min(width/510,height/220),placed=[];
 const labels=[...svg.querySelectorAll('.dashboard-point-value')];
 for(const label of labels)label.setAttribute('visibility','hidden');
 const visible=labels.filter(el=>!el.closest('.is-muted-role'));
 // Reserve both endpoints before dense interior labels consume their space.
 const first=Math.min(...visible.map(el=>Number(el.dataset.x))),last=Math.max(...visible.map(el=>Number(el.dataset.x)));
 const priority=el=>Number(el.dataset.x)===last?2:Number(el.dataset.x)===first?1:0;
 const ordered=visible.sort((a,b)=>priority(b)-priority(a)||Number(b.dataset.x)-Number(a.dataset.x)||Number(a.dataset.y)-Number(b.dataset.y));
 for(const el of ordered){
  const x=Number(el.dataset.x),y=Number(el.dataset.y);
  // Keep labels within the allocated plot gutter in physical pixels.
  const half=Math.max(25,(el.getComputedTextLength?.()||44)/2+3);
  const left=dashboardPlotLayout(width,height).axis*scale+10+half;
  const px=Math.max(left,Math.min(510*scale-half,x*scale)),lx=px/scale;
  const offsets=[-13,16,-32,35,-51,54,-70,73];
  for(const dy of offsets){
   const py=y+dy/scale,cy=py*scale;
   if(py<12||py>191||placed.some(p=>Math.abs(p.x-px)<52&&Math.abs(p.y-cy)<18))continue;
   if(visible.some(other=>Math.abs(Number(other.dataset.x)*scale-px)<25&&Math.abs(Number(other.dataset.y)*scale-cy)<9))continue;
   el.setAttribute('x',lx);el.setAttribute('y',py);el.setAttribute('visibility','visible');placed.push({x:px,y:cy});break;
  }
 }
}
const dayIndex=day=>Date.parse(day+'T00:00:00Z')/86400000;
// The plot fills its panel, but text stays in CSS pixels rather than stretching
// with the SVG's independent horizontal/vertical scale factors.
export function syncDashboardTextScale(svg,width,height){
 if(!(width>0&&height>0))return;
 layoutPlot(svg,width,height);
 layoutValues(svg,width,height);
 for(const text of svg.querySelectorAll('text')){const x=Number(text.getAttribute('x')),y=Number(text.getAttribute('y'));text.setAttribute('transform',`translate(${x} ${y}) scale(${1/Math.min(width/510,height/220)}) translate(${-x} ${-y})`);}
}
const textObserver=typeof ResizeObserver==='undefined'?null:new ResizeObserver(entries=>{for(const {target,contentRect}of entries){if(!target.isConnected){textObserver.unobserve(target);continue;}syncDashboardTextScale(target,contentRect.width,contentRect.height);}});
function roleLegend(data){
 const legend=node('div',undefined,'dashboard-legend'),series=data?.series??[];
 const latestDay=series.flatMap(s=>s.points.map(p=>p.day)).sort().at(-1);
 for(const role of ['tank','damage','support']){
  // Use the common latest observation day; never present an older valid value as current.
  const point=series.find(s=>s.role===role)?.points.findLast(p=>p.day===latestDay);
  const entry=node('span',undefined,'dashboard-'+role),name=roleText(role),value=node('strong',Number.isFinite(point?.value)?point.value.toFixed(1)+'%':t('미제공'));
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
 chart.dataset.selectedRole=role;
 const visible=key=>role==='all'||key===role;
 for(const group of chart.querySelectorAll('[data-trace-role],[data-value-role]')){
  const off=!visible(group.dataset.traceRole??group.dataset.valueRole);
  group.classList.toggle('is-muted-role',off);
  group.setAttribute('aria-hidden',String(off));
  for(const dot of group.querySelectorAll('circle'))dot.setAttribute('tabindex',off?'-1':'0');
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
 const observedDays=[...new Set(points.map(p=>dayIndex(p.day)))].sort((a,b)=>a-b),minDay=observedDays[0],maxDay=observedDays.at(-1);
 const min=Math.max(0,Math.floor((Math.min(...points.map(p=>p.value))-2)/5)*5),max=Math.min(100,Math.ceil((Math.max(...points.map(p=>p.value))+2)/5)*5);
 root.classList.toggle('is-single-observation',minDay===maxDay);
 // Equal spacing is by actual observation day, not elapsed calendar time.
 const x=p=>{if(observedDays.length===1)return 278;const day=dayIndex(p.day);const next=observedDays.findIndex(d=>d>=day);if(next<=0)return next===0?76:480;const before=observedDays[next-1],after=observedDays[next];return 76+(next-1+(day-before)/(after-before))*404/(observedDays.length-1);},y=p=>175-(p.value-min)/Math.max(1,max-min)*145;
 const svg=svgNode('svg',{viewBox:'0 0 510 220',preserveAspectRatio:'xMidYMid meet',role:'img','aria-label':t('dashboard.graphLabel')});
 const title=svgNode('title');title.textContent=t('dashboard.graphLabel');svg.append(title);
 for(let i=0;i<4;i++){const value=min+(max-min)*i/3,py=175-145*i/3;svg.append(svgNode('line',{x1:76,x2:480,y1:py,y2:py,class:'dashboard-gridline'}));const text=svgNode('text',{x:58,y:py+4,'text-anchor':'end',class:'dashboard-axis-value'});text.textContent=value.toFixed(1)+'%';svg.append(text);}
 for(const day of [...new Set(points.map(p=>p.day))].sort().filter((_,i,all)=>all.length<=5||i===0||i===all.length-1||i===Math.floor(all.length/2))){const text=svgNode('text',{x:x({day}),y:202,'text-anchor':'middle'});text.textContent=new Date(day+'T00:00:00Z').toLocaleDateString(formatLocale(),{month:'numeric',day:'numeric',timeZone:'UTC'});svg.append(text);}
 const uid='dashboard-history-'+(++chartSequence),defs=svgNode('defs'),clip=svgNode('clipPath',{id:uid}),rect=svgNode('rect',{x:0,y:0,width:510,height:195});rect.dataset.dashboardReveal='';clip.append(rect);defs.append(clip);svg.append(defs);
 const traces=svgNode('g',{'clip-path':`url(#${uid})`}),valueLayer=svgNode('g',{'aria-hidden':'true'});
 for(const patch of PATCH_CATALOG){const day=patch.publishedDate??patch.date;if(dayIndex(day)<minDay||dayIndex(day)>maxDay)continue;const marker=svgNode('line',{x1:x({day}),x2:x({day}),y1:25,y2:175,class:'dashboard-patch-marker'});const hint=svgNode('title');hint.textContent=`${day} · ${patch.id} · ${t('dashboard.patchBoundary')}`;marker.append(hint);svg.append(marker);}
 const table=node('table'),accessible=node('div',undefined,'sr-only');accessible.append(table);table.append(node('caption',t('dashboard.graphLabel')));
 for(const series of data.series){const group=svgNode('g',{'data-trace-role':series.role}),values=svgNode('g',{'data-value-role':series.role});valueLayer.append(values);let last=null,d='',observed=[];for(const p of series.points){if(!Number.isFinite(p.value))continue;const contiguous=last!==null;d+=`${contiguous?'L':'M'}${x(p).toFixed(2)},${y(p).toFixed(2)} `;last=p;observed.push(p);
   const dot=svgNode('circle',{cx:x(p),cy:y(p),r:3.2,tabindex:0,role:'img',class:'dashboard-dot dashboard-'+series.role+(p.partial?' dashboard-dot-partial':'')});const hint=svgNode('title');hint.textContent=`${roleName(series.role)} · ${p.day} · ${p.value.toFixed(2)}% · ${t('dashboard.meanCoverage',{count:p.count,total:p.targetCount??p.count})} · ${p.observedAt??p.day}`;if(p.partial)hint.textContent+=' · '+(p.excludedHeroes??[]).join(', ')+' — '+t('미제공');hint.textContent+=verifiedPatch(p)?` · ${p.patch}`:t(' · 패치 미확인');if(p.partial){dot.setAttribute('fill-opacity','0.45');dot.setAttribute('stroke-width','2');dot.setAttribute('stroke-dasharray','2 1');}dot.setAttribute('aria-label',hint.textContent);dot.append(hint);dot.dataset.day=p.day;dot.dataset.time=p.time;group.append(dot);
   const value=svgNode('text',{x:x(p),y:y(p)-12,'text-anchor':'middle',class:'dashboard-point-value dashboard-value-'+series.role,'aria-hidden':'true','data-x':x(p),'data-y':y(p)});value.textContent=p.value.toFixed(1)+'%';values.append(value);
   const row=node('tr');row.dataset.rowRole=series.role;row.append(node('th',roleName(series.role)+' · '+p.day),node('td',p.value.toFixed(2)+'% · '+t('dashboard.meanCoverage',{count:p.count,total:p.targetCount??p.count})));table.append(row);
  }const path=svgNode('path',{d,fill:'none',class:'dashboard-line dashboard-'+series.role});group.prepend(path);if(observed.length>1){const gradient=svgNode('linearGradient',{id:uid+'-'+series.role,x1:'0%',y1:'0%',x2:'0%',y2:'100%'});gradient.append(svgNode('stop',{offset:'0%','stop-color':roleColors[series.role],'stop-opacity':'.18'}),svgNode('stop',{offset:'100%','stop-color':roleColors[series.role],'stop-opacity':'0'}));defs.append(gradient);group.prepend(svgNode('polygon',{points:[[x(observed[0]),175],...observed.map(p=>[x(p),y(p)]),[x(observed.at(-1)),175]].map(p=>p.join(',')).join(' '),fill:`url(#${uid}-${series.role})`,class:'dashboard-history-area','aria-hidden':'true'}));}traces.append(group);
 }
 svg.append(traces,valueLayer);root.append(svg,accessible);textObserver?.observe(svg);
 const tooltip=node('output',undefined,'dashboard-history-tooltip');tooltip.hidden=true;root.append(tooltip);
 const show=event=>{const dot=event.target.closest?.('.dashboard-dot');if(dot){tooltip.textContent=dot.getAttribute('aria-label');tooltip.hidden=false;}};
 const hide=event=>{if(!event.relatedTarget?.closest?.('.dashboard-dot'))tooltip.hidden=true;};
 root.addEventListener('focusin',show);root.addEventListener('pointerover',show);root.addEventListener('focusout',hide);root.addEventListener('pointerout',hide);
 root.append(roleLegend(data));
 root.append(node('small'));const spacing=node('small',undefined,'dashboard-caption');spacing.textContent=t('dashboard.observationSpacing');root.append(spacing);selectHistoryRole(root,role);
 return root;
}
export function animateDashboardHistory(root){
 const svg=root?.querySelector('svg');if(svg?.isConnected){const rect=svg.getBoundingClientRect();syncDashboardTextScale(svg,rect.width,rect.height);}
 if(!root?.isConnected||root.closest('[hidden]')||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return ()=>{};
 const animations=[];
 try{const reveal=root.querySelector('[data-dashboard-reveal]');if(reveal?.animate)animations.push(reveal.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:520,easing:'cubic-bezier(0.22, 1, 0.36, 1)'}));for(const dot of root.querySelectorAll('.dashboard-dot'))if(dot.animate)animations.push(dot.animate([{opacity:0},{opacity:1}],{duration:240,delay:220,fill:'backwards'}));}catch{}
 return ()=>animations.forEach(a=>a.cancel());
}
