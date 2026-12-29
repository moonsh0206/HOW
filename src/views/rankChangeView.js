import {t,formatLocale} from '../i18n/i18n.js';
import {node} from './dom.js';
// Stable tracks are shared by the dashboard and both roster layouts.
export function rankChangeMarker(change){
 const marker=node('small',undefined,'rank-change');
 if(!change){marker.classList.add('rank-empty');marker.setAttribute('aria-hidden','true');return marker;}
 const delta=change.delta;marker.classList.add(delta>0?'rank-up':delta<0?'rank-down':'rank-equal');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 12 12');svg.setAttribute('aria-hidden','true');svg.classList.add('rank-chevron');
 const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',delta>0?'M2.5 7.5 6 4 9.5 7.5':delta<0?'M2.5 4.5 6 8 9.5 4.5':'M3 4.5h6 M3 7.5h6');svg.append(path);
 marker.append(svg,node('span',delta===0?'':String(Math.abs(delta)),'rank-delta-value'));
 const date=value=>new Date(value).toLocaleString(formatLocale(),{timeZone:'Asia/Seoul'});
 let text=change.basis==='daily-observation'?t('rank.dailyPositions',{previousRank:change.previousRank,currentRank:change.currentRank,previous:date(change.previousAt),current:date(change.currentAt)}):t('rank.daily',{previous:change.previousAt,current:change.currentAt});
 if(change.commonHeroes)text+=' · '+t('rank.commonHeroes');
 if(change.patchChanged)text+=' · '+t('rank.crossPatch');
 marker.tabIndex=0;marker.setAttribute('role','img');marker.setAttribute('aria-label',`${text}: ${delta>0?'+':''}${delta}`);marker.title=text;marker.dataset.tooltip=text;marker.dataset.delta=String(delta);return marker;
}
export function rankPosition(ordinal,change){const group=node('span',undefined,'rank-position');group.append(node('span',ordinal==null?'—':String(ordinal),'rank-current'),rankChangeMarker(change));return group;}
