import {node} from './dom.js';
import {roleName} from './roleIcon.js';
import {formatLocale,t} from '../i18n/i18n.js';
export function attachDashboardInteraction(root,svg,data,svgNode){
 const visibleRoles=()=>root.dataset.selectedRole&&root.dataset.selectedRole!=='all'?[root.dataset.selectedRole]:['tank','damage','support'];
 const visibleDays=()=>[...new Set(data.series.filter(s=>visibleRoles().includes(s.role)).flatMap(s=>s.points.filter(p=>Number.isFinite(p.value)).map(p=>p.day)))].sort();
 const cursor=svgNode('g',{class:'dashboard-cursor','aria-hidden':'true',visibility:'hidden'});cursor.append(svgNode('line',{x1:0,x2:0,y1:24,y2:175}));svg.append(cursor);
 const tooltip=node('output',undefined,'dashboard-history-tooltip');tooltip.hidden=true;tooltip.setAttribute('aria-live','polite');tooltip.setAttribute('aria-atomic','true');root.append(tooltip);
 svg.setAttribute('tabindex','0');svg.setAttribute('role','group');svg.setAttribute('aria-description',t('dashboard.graphKeyboard'));let index=-1;
 const clear=()=>{index=-1;tooltip.hidden=true;cursor.setAttribute('visibility','hidden');for(const d of svg.querySelectorAll('.dashboard-dot'))d.classList.remove('is-selected');};root.clearHistorySelection=clear;
 function select(next){const days=visibleDays();if(!days.length)return;next=Math.max(0,Math.min(days.length-1,next));const day=days[next],dot=[...svg.querySelectorAll('.dashboard-dot')].find(d=>d.dataset.day===day&&visibleRoles().includes(d.closest('[data-trace-role]')?.dataset.traceRole))??[...svg.querySelectorAll('[data-observation-day]')].find(d=>d.dataset.observationDay===day);if(!dot)return;
  const cx=Number(dot.tagName==='circle'?dot.getAttribute('cx'):dot.getAttribute('x'));cursor.style.transform=`translateX(${cx}px)`;cursor.setAttribute('visibility','visible');
  for(const d of svg.querySelectorAll('.dashboard-dot'))d.classList.toggle('is-selected',d.dataset.day===day&&visibleRoles().includes(d.closest('[data-trace-role]')?.dataset.traceRole));
  if(index!==next||tooltip.hidden){const date=node('strong',day.replaceAll('-','.'));tooltip.replaceChildren(date);for(const role of visibleRoles()){const p=data.series.find(s=>s.role===role)?.points.find(p=>p.day===day),row=node('span',undefined,'dashboard-tooltip-row'),name=node('span',roleName(role),'dashboard-'+role),value=node('b',Number.isFinite(p?.value)?p.value.toFixed(2)+'%':t('미제공'));row.append(name,value);tooltip.append(row);}}
  index=next;tooltip.hidden=false;root.dataset.selectedDay=day;
  const r=svg.getBoundingClientRect(),scale=Math.min((r.width||510)/510,(r.height||220)/220),px=(r.width-510*scale)/2+cx*scale,w=tooltip.getBoundingClientRect().width||174;
  tooltip.style.left=Math.max(8,Math.min((root.clientWidth||r.width||510)-w-8,px+12+w<(root.clientWidth||r.width||510)?px+12:px-w-12))+'px';
 }
 root.refreshHistorySelection=()=>{if(index>=0)select(index);};
 function pointer(event){const days=visibleDays();const r=svg.getBoundingClientRect(),scale=Math.min((r.width||510)/510,(r.height||220)/220),x=(event.clientX-r.left-((r.width||510)-510*scale)/2)/scale;let closest=0,distance=Infinity;
  days.forEach((day,i)=>{const dot=[...svg.querySelectorAll('[data-observation-day]')].find(d=>d.dataset.observationDay===day),diff=Math.abs(Number(dot?.getAttribute('x'))-x);if(diff<distance){distance=diff;closest=i;}});select(closest);
 }
 svg.addEventListener('pointermove',pointer);svg.addEventListener('pointerdown',event=>{pointer(event);if(event.pointerType==='touch')svg.setPointerCapture?.(event.pointerId);});
 svg.addEventListener('pointerleave',event=>{if(event.pointerType!=='touch')clear();});svg.addEventListener('pointercancel',clear);
 svg.addEventListener('focus',()=>select(visibleDays().length-1));svg.addEventListener('blur',clear);
 svg.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End','Escape'].includes(event.key))return;event.preventDefault();if(event.key==='Escape'){clear();return;}select(event.key==='Home'?0:event.key==='End'?visibleDays().length-1:(index<0?visibleDays().length-1:index)+(event.key==='ArrowLeft'?-1:1));});
}
