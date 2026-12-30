import {t} from '../i18n/i18n.js';
import {comparableMetaPoints} from '../models/heroMetaTrendModel.js';

const svgNode=(tag,attributes={})=>{const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [key,value]of Object.entries(attributes))node.setAttribute(key,String(value));return node;};
let gradientSequence=0;

export function heroMetaTrendCell(points=[],heroName='',tag='td'){
 const cell=document.createElement(tag);cell.className='hero-meta-trend';
 if(points.length<2||!points.some((point,i)=>i&&comparableMetaPoints(points[i-1],point))){cell.textContent=t('기록 부족');return cell;}
 const details=document.createElement('details'),summary=document.createElement('summary');details.className='meta-trend-details';
 const label=t('메타스코어 추이 · 7일'),description=`${heroName} ${label}: ${points.map(point=>`${point.date} ${point.score.toFixed(1)}`).join(', ')}`;summary.setAttribute('aria-label',description);
 const svg=svgNode('svg',{viewBox:'0 0 126 40','aria-hidden':'true',focusable:'false'});
 const gradientId=`meta-trend-shade-${++gradientSequence}`,defs=svgNode('defs'),gradient=svgNode('linearGradient',{id:gradientId,x1:'0',y1:'0',x2:'0',y2:'1'});
 gradient.append(svgNode('stop',{offset:'0%','stop-color':'#76c4ff','stop-opacity':'.2'}),svgNode('stop',{offset:'55%','stop-color':'#76c4ff','stop-opacity':'.08'}),svgNode('stop',{offset:'100%','stop-color':'#76c4ff','stop-opacity':'0'}));defs.append(gradient);svg.append(defs);
 const values=points.map(point=>point.score),min=Math.min(...values),max=Math.max(...values),span=Math.max(2,max-min);
 const position=point=>({x:4+(Date.parse(`${point.date}T00:00:00Z`)-Date.parse(`${points[0].date}T00:00:00Z`))/86400000*19.5,y:20-(point.score-(min+max)/2)/span*24});
 const lastPoint=position(points.at(-1));
 svg.append(svgNode('path',{d:`M4 37 H${lastPoint.x}`,class:'meta-trend-baseline',fill:'none'}));
 for(let i=1;i<points.length;i++){
  if(!comparableMetaPoints(points[i-1],points[i]))continue;
  const a=position(points[i-1]),b=position(points[i]);
  svg.append(svgNode('path',{d:`M${a.x} ${a.y} L${b.x} ${b.y} L${b.x} 37 L${a.x} 37 Z`,fill:`url(#${gradientId})`,stroke:'none'}));
  svg.append(svgNode('path',{d:`M${a.x} ${a.y} L${b.x} ${b.y}`,class:'meta-trend-line',fill:'none'}));
 }
 svg.append(svgNode('circle',{cx:lastPoint.x,cy:lastPoint.y,r:2.6,class:'meta-trend-last'}));summary.append(svg);
 let baselineIndex=points.length-1;
 while(baselineIndex>0&&comparableMetaPoints(points[baselineIndex-1],points[baselineIndex]))baselineIndex--;
 const comparison=document.createElement('span');comparison.className='meta-trend-comparison';
 if(baselineIndex<points.length-1){
  const baseline=points[baselineIndex],delta=points.at(-1).score-baseline.score;
  const date=document.createElement('span');date.className='meta-trend-reference';date.textContent=`${baseline.date.slice(5).replace('-','.')} ${baseline.score.toFixed(1)}`;
  const change=document.createElement('strong');change.className=`meta-trend-delta ${delta>0?'is-up':delta<0?'is-down':'is-flat'}`;change.textContent=`${delta>0?'+':''}${delta.toFixed(1)}`;
  comparison.append(date,change);
 }else{comparison.textContent=t('기록 부족');}
 summary.append(comparison);details.append(summary);
 const history=document.createElement('ul');history.className='meta-trend-history';for(const point of points){const row=document.createElement('li');row.textContent=`${point.date} · ${point.score.toFixed(1)}`;history.append(row);}details.append(history);cell.append(details);return cell;
}
