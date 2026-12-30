import {t,formatLocale} from '../i18n/i18n.js';
import {rateStatus} from '../models/statisticsQuality.js';

const FIELDS=['winRate','pickRate','banRate'];
const svg=(tag,attributes={})=>{const element=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [name,value] of Object.entries(attributes))element.setAttribute(name,String(value));return element;};
const date=at=>new Date(at).toLocaleDateString(formatLocale(),{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'});

export function hotComparisonData(hero,previous){
 const old=previous?.records?.find(record=>record.hero===hero.key);
 return FIELDS.flatMap(key=>{
  const before=old?.[key],after=hero.statistics?.[key];
  if(rateStatus(old,key)!=='available'||rateStatus(hero.statistics,key)!=='available'||![before,after].every(Number.isFinite))return [];
  const maximum=Math.min(100,Math.max(5,Math.ceil(Math.max(before,after)*1.1/5)*5));
  const label=key==='winRate'?t('승률'):key==='pickRate'?t('픽률'):t('밴률');
  return [{key,label,before,after,maximum}];
 });
}

function comparisonGraph(metrics){
 const chart=svg('svg',{viewBox:'0 0 190 166',role:'img','aria-label':metrics.map(metric=>`${metric.label} ${metric.before.toFixed(1)}% → ${metric.after.toFixed(1)}%`).join(', ')});
 const count=metrics.length,center=[95,79],radius=59;
 const axis=index=>{const angle=(-90+index*360/count)*Math.PI/180;return [Math.cos(angle),Math.sin(angle)];};
 const point=(metric,index,value)=>{const [dx,dy]=axis(index),scale=value/metric.maximum;return [center[0]+dx*radius*scale,center[1]+dy*radius*scale];};
 for(let index=0;index<count;index++){
  const [dx,dy]=axis(index),edge=[center[0]+dx*radius,center[1]+dy*radius];
  chart.append(svg('line',{x1:center[0],y1:center[1],x2:edge[0],y2:edge[1],class:'hot-axis'}));
  const label=svg('text',{x:center[0]+dx*76,y:center[1]+dy*72,class:'hot-axis-label','text-anchor':'middle'});label.textContent=metrics[index].label;chart.append(label);
 }
 if(count===3)chart.append(svg('polygon',{points:metrics.map((_,index)=>{const [dx,dy]=axis(index);return `${center[0]+dx*radius},${center[1]+dy*radius}`;}).join(' '),class:'hot-axis-frame'}));
 const coordinates=key=>metrics.map((metric,index)=>point(metric,index,metric[key]).join(',')).join(' ');
 const tag=count===3?'polygon':'polyline';
 chart.append(svg(tag,{points:coordinates('before'),class:'hot-before'}));
 chart.append(svg(tag,{points:coordinates('after'),class:'hot-after'}));
 for(let index=0;index<count;index++){
  const metric=metrics[index],delta=metric.after-metric.before;
  const [oldX,oldY]=point(metric,index,metric.before),[x,y]=point(metric,index,metric.after);
  if(delta!==0){
   const [dx,dy]=axis(index),offset=4;
   const band=svg('polygon',{points:[
    [oldX-dy*offset,oldY+dx*offset],[x-dy*offset,y+dx*offset],
    [x+dy*offset,y-dx*offset],[oldX+dy*offset,oldY-dx*offset]
   ].map(pair=>pair.join(',')).join(' '),class:`hot-delta-band ${delta>0?'is-up':'is-down'}`});
   chart.append(band);
  }
  chart.append(svg('circle',{cx:x,cy:y,r:3,class:`hot-current-point ${delta>0?'is-up':delta<0?'is-down':'is-flat'}`}));
 }
 return chart;
}

export function renderHotWorkspace(host,trend,previous,allowedKeys){
 host.replaceChildren();
 const heroes=trend.heroes.filter(hero=>allowedKeys.has(hero.key)).slice(0,3);
 for(const hero of heroes){
  const metrics=hotComparisonData(hero,previous);
  const card=document.createElement('a');card.className='hot-workspace-card';card.href=`#/heroes/${hero.key}`;
  const identity=document.createElement('div');identity.className='hot-workspace-identity';
  const portrait=document.createElement('span');portrait.className='portrait';portrait.textContent=hero.name?.slice(0,1)??'';
  if(hero.portrait){const image=document.createElement('img');image.src=hero.portrait;image.alt='';image.loading='lazy';image.addEventListener('error',()=>image.remove(),{once:true});portrait.append(image);}
  const text=document.createElement('span'),name=document.createElement('strong');name.textContent=hero.name;
  const role=document.createElement('small');role.textContent=hero.role==='tank'?t('돌격'):hero.role==='damage'?t('공격'):t('지원');text.append(name,role);identity.append(portrait,text);
  const times=document.createElement('p');times.className='hot-workspace-dates';times.textContent=`${date(trend.previousAt)} → ${date(trend.currentAt)}`;
  const body=document.createElement('div');body.className='hot-workspace-body';
  if(metrics.length>=2){const visual=document.createElement('div');visual.className='hot-workspace-visual';const graph=comparisonGraph(metrics);const legend=document.createElement('small');legend.className='hot-workspace-legend';legend.textContent=`○ ${t('이전 관측')}  ● ${t('현재 관측')}`;const scale=document.createElement('small');scale.className='hot-workspace-scale';scale.textContent=`${t('축 최대치')}: ${metrics.map(metric=>`${metric.label} ${metric.maximum}%`).join(' · ')}`;visual.append(graph,legend,scale);body.append(visual);}
  const list=document.createElement('dl');list.className='hot-workspace-metrics';
  for(const metric of metrics){
   const row=document.createElement('div'),term=document.createElement('dt'),value=document.createElement('dd');
   const delta=metric.after-metric.before,deltaLabel=document.createElement('strong'),range=document.createElement('span');
   row.className=`hot-metric-row ${delta>0?'is-up':delta<0?'is-down':'is-flat'}`;
   term.textContent=metric.label;deltaLabel.className='hot-metric-delta';deltaLabel.textContent=`${delta>0?'▲ ':delta<0?'▼ ':'– '}${delta>0?'+':''}${delta.toFixed(1)}%p`;
   range.className='hot-metric-range';range.textContent=`${metric.before.toFixed(1)}% → ${metric.after.toFixed(1)}%`;
   value.append(deltaLabel,range);row.append(term,value);list.append(row);
  }
  if(metrics.length<3){const note=document.createElement('p');note.className='hot-workspace-missing';note.textContent=t('밴률 비교 기록 없음');list.append(note);}
  body.append(list);card.append(identity,times,body);host.append(card);
 }
}
