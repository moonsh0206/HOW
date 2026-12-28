import {t} from '../i18n/i18n.js';
import {node,image} from './dom.js';

function group(items,title,kind){
 if(!items.length)return null;
 const section=node('div',undefined,`counter-group counter-group-${kind}`);
 section.append(node('h3',title,'counter-group-title'));
 const list=node('ul',undefined,'counter-list');
 for(const hero of items){
  const item=node('li'),link=node('a',undefined,'counter-hero');
  link.href=`#/heroes/${hero.heroKey}`;
  const portrait=node('span',hero.name.slice(0,1),'counter-portrait');
  if(hero.portrait)portrait.append(image(hero.portrait));
  link.append(portrait,node('strong',hero.name));item.append(link);
  list.append(item);
 }
 section.append(list);return section;
}

export function renderCounters(data){
 const panel=node('section',undefined,'counter-panel');panel.setAttribute('aria-labelledby','counter-title');
 const heading=node('h2',t('counter.title'));heading.id='counter-title';
 const head=node('div',undefined,'counter-panel-heading'),help=node('details',undefined,'counter-help');
 const icon=node('summary','ⓘ');icon.setAttribute('aria-label',t('counter.methodText'));
 help.append(icon,node('p',t('counter.methodText')));head.append(heading,help);panel.append(head);
 if(data.status==='error'||!data.counteredBy?.length){
  panel.append(node('p',data.status==='error'?t('counter.error'):t('counter.empty'),'empty-note'));return panel;
 }
 const priority=data.counteredBy.filter(hero=>hero.tier!=='conditional');
 const conditional=data.counteredBy.filter(hero=>hero.tier==='conditional');
 const featured=priority.slice(0,3),featuredConditional=conditional.slice(0,2),morePriority=priority.slice(3),moreConditional=conditional.slice(featuredConditional.length);
 for(const section of [group(featured,t('counter.priority'),'priority'),group(featuredConditional,t('counter.conditional'),'conditional')])if(section)panel.append(section);
 if(morePriority.length||moreConditional.length){
  const more=node('details',undefined,'counter-more');more.append(node('summary',t('counter.more')));
  for(const section of [group(morePriority,t('counter.priority'),'priority'),group(moreConditional,t('counter.conditional'),'conditional')])if(section)more.append(section);
  panel.append(more);
 }
 return panel;
}
