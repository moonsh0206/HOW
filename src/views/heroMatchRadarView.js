import {traitPreference} from '../models/heroMatchAnalysisModel.js';
import {getLanguage} from '../i18n/i18n.js';
import {node,m} from './heroMatchCommon.js';
export function radarPoint(index,count,value,radius=92){const angle=index*2*Math.PI/count;return [180+Math.sin(angle)*radius*value/100,154-Math.cos(angle)*radius*value/100];}
export function renderHeroMatchRadar(result,keys,title){
 const host=node('section',undefined,'match-chart'),ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');host.append(node('h2',title));svg.setAttribute('viewBox','0 0 360 310');svg.setAttribute('class','match-radar');svg.setAttribute('role','group');svg.setAttribute('aria-label',title+' · 0–100');
 const add=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const [key,value]of Object.entries(attrs))e.setAttribute(key,String(value));svg.append(e);return e;};
 const polygon=values=>keys.map((key,i)=>radarPoint(i,keys.length,values[key]).join(',')).join(' ');
 for(const value of [25,50,75,100])add('polygon',{points:polygon(Object.fromEntries(keys.map(k=>[k,value]))),class:'match-radar-grid'});
 for(const [i,key]of keys.entries()){const p=radarPoint(i,keys.length,100),label=radarPoint(i,keys.length,100,132);add('line',{x1:180,y1:154,x2:p[0],y2:p[1],class:'match-radar-grid'});add('text',{x:label[0],y:label[1],'text-anchor':'middle','dominant-baseline':'middle'}).textContent=m(key);}
 for(const [traits,className]of [[result.top[0].hero.traits,'match-radar-hero'],[result.traits,'match-radar-user']])add('polygon',{points:polygon(traits),class:className});
 const output=node('output',m('radarHint'),'match-radar-value');output.setAttribute('aria-live','polite');
 for(const [i,key]of keys.entries()){const user=result.traits[key],hero=result.top[0].hero.traits[key],point=radarPoint(i,keys.length,user),target=add('circle',{cx:point[0],cy:point[1],r:12,class:'match-radar-target',tabindex:0,role:'button','data-axis':key,'data-user-value':user,'data-hero-value':hero,'aria-label':`${m(key)} · ${m('profile')} ${user.toFixed(1)} / ${m('hero')} ${hero.toFixed(1)}`});const visible=add('circle',{cx:point[0],cy:point[1],r:3,class:'match-radar-dot','pointer-events':'none'});visible.setAttribute('aria-hidden','true');const show=()=>{output.textContent=target.getAttribute('aria-label')+' · '+traitPreference(key,user,getLanguage());};for(const event of ['focus','pointerenter','click'])target.addEventListener(event,show);target.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();show();}});}
 const table=node('dl',undefined,'match-trait-values');for(const key of keys){const dd=node('dd'),button=node('button',`${result.traits[key].toFixed(1)} / ${result.top[0].hero.traits[key].toFixed(1)}`);button.type='button';button.setAttribute('aria-label',m(key)+' · '+button.textContent);button.addEventListener('click',()=>{output.textContent=`${m(key)} · ${m('profile')} ${result.traits[key].toFixed(1)} / ${m('hero')} ${result.top[0].hero.traits[key].toFixed(1)}`;});dd.append(button);table.append(node('dt',m(key)),dd);}
 const details=node('details',undefined,'match-radar-details');details.append(node('summary',m('radarValues')),table);
 const legend=node('div',undefined,'match-radar-legend');legend.append(node('span',m('profile'),'match-legend-user'),node('span',m('hero'),'match-legend-hero'),node('small','0–100'));
 host.append(svg,legend,output,details);return host;
}
