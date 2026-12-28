import {t} from '../i18n/i18n.js';
import {node,image} from './dom.js';

function heroList(heroes){
 const list=node('ul',undefined,'counter-list');
 for(const hero of heroes){
  const li=node('li'),link=node('a',undefined,'counter-hero');link.href=`#/heroes/${hero.allyHeroKey}`;
  const portrait=node('span',hero.name.slice(0,1),'counter-portrait');if(hero.portrait)portrait.append(image(hero.portrait));
  link.append(portrait,node('strong',hero.name));li.append(link);
  list.append(li);
 }
 return list;
}

export function renderSynergies(data){
 const panel=node('section',undefined,'synergy-panel');panel.setAttribute('aria-labelledby','synergy-title');
 const title=node('h2',t('시너지 영웅'));title.id='synergy-title';panel.append(title);
 if(data.status==='error'){panel.append(node('p',t('시너지 정보를 표시할 수 없습니다.'),'empty-note'));return panel;}
 const allies=data.allies??[],featured=featuredSynergyRows(data);
 if(featured.length)panel.append(node('h3',t('synergy.team'),'synergy-pair-title'),heroList(featured));
 const remaining=allies.slice(3);
 if(remaining.length){const more=node('details',undefined,'synergy-more');more.append(node('summary',t('counter.more')),heroList(remaining));panel.append(more);}
 const supportPairs=(data.supportPairs??[]).filter(row=>!featured.some(ally=>ally.allyHeroKey===row.allyHeroKey));
 const damagePairs=(data.damagePairCandidates??[]).filter(row=>!featured.some(ally=>ally.allyHeroKey===row.allyHeroKey));
 if(supportPairs.length){
  panel.append(node('h3',t('synergy.supportPair'),'synergy-pair-title'),heroList(supportPairs));
 }
 if(damagePairs.length)panel.append(node('h3',t('synergy.damagePair'),'synergy-pair-title'),heroList(damagePairs));
 if(!featured.length&&!supportPairs.length&&!damagePairs.length)panel.append(node('p',t('시너지 영웅이 없습니다.'),'empty-note'));
 return panel;
}
export function featuredSynergyRows(data){
 const allies=data.allies??[];
 return allies.slice(0,3);
}
