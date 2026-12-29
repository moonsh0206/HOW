import {node} from './dom.js';
import {getLanguage,t} from '../i18n/i18n.js';
import {localizedSourceFact,officialRecordLink,projectOfficialLocale} from '../models/officialFactModel.js';
import {officialFactUnit} from '../models/officialFactUnits.js';
export {officialFactUnit} from '../models/officialFactUnits.js';
import heroNames from '../data/patchHeroNames.json' with {type:'json'};

const excerpt=text=>text.length>220?text.slice(0,217)+'…':text;
const external=(label,url,className)=>{const link=node('a',label,className);link.href=url;link.target='_blank';link.rel='noopener noreferrer';return link;};
const heroName=c=>localizedSourceFact(c,getLanguage())?.heroName??c.officialHeroNames?.[getLanguage()]??(()=>{const h=heroNames.find(h=>h.key===c.heroKey);return h?.[getLanguage()==='ko'?'name':getLanguage()==='ja'?'nameJa':'nameEn']??c.heroKey;})();
export function factLanguageLabel(c){return {ko:t('patch.source.ee9a0ed062'),en:t('patch.source.c7ee925082'),ja:t('patch.source.d519749289')}[getLanguage()];}
export function sourceFactItem(c){
 const lang=getLanguage(),native=localizedSourceFact(c,lang),row=node('div',undefined,'hero-patch-change');
 row.dataset.changeId=c.id;row.dataset.verification='official-source';row.dataset.changeType=c.changeType;
 row.dataset.localization=native?'available':c.localeStatus?.[lang]==='review'?'review':'awaiting';
 row.append(node('h3',native?.abilityName==='General'?t('기본 능력'):native?.abilityName??t('patch.source.ability')));
 const label=c.directionStatus==='pending'?t('patch.source.e33bdc1009'):{buff:t('버프'),nerf:t('너프'),bugfix:t('버그 수정')}[c.changeType]??t('patch.source.53ad628da0');
 row.append(node('span',label,'patch-change-tag patch-'+c.changeType));
 if(['new','rework','functional'].includes(c.category))row.append(node('small',({new:t('patch.source.6961ac31f4'),rework:t('patch.source.ed87c35025'),functional:t('patch.source.5ca0cc51c4')})[c.category]));
 if(native&&Number.isFinite(c.before)&&Number.isFinite(c.after)){const unit=officialFactUnit(c.unit,lang);row.append(node('strong',`${c.before}${unit} → ${c.after}${unit}`,'patch-values'));}
 const meta=node('div',undefined,'patch-fact-meta');
 if(native){const text=node('p',excerpt(native.text),'patch-summary');text.lang=native.language;row.append(text);meta.append(node('small',factLanguageLabel(c),'patch-source-language'),external(t('patch.source.localLink'),native.sourceUrl));}
 else {row.append(node('p',c.localeStatus?.[lang]==='review'?t('patch.source.localeReview'):t('patch.source.awaiting'),'patch-summary'));const english=localizedSourceFact(c,'en');if(english)meta.append(external(t('patch.source.englishLink'),english.sourceUrl));}
 const verifiedLocales=Object.values(c.texts??{}).filter(x=>x.language===x.sourceUrl?.split('/')[3]?.slice(0,2));
 meta.append(node('small',verifiedLocales.length>1?t('patch.source.cross'):t('patch.source.single')));row.append(meta);
 return row;
}
export function sourcePatchNote(note){
 const lang=getLanguage(),latest=projectOfficialLocale(note.sourceRecord,lang);
 const latestStatus=latest.localizations?.[lang]?.status;
 const waiting=!['available','partial'].includes(latestStatus);
 const r=latest;
 const local=r.localizations?.[lang],available=['available','partial'].includes(local?.status),card=node('section',undefined,'patch-note-card');
 card.id='current-patch-note';card.dataset.patchId=latest.patchId;card.dataset.displayedPatchId=r.patchId;card.dataset.revision=r.revision;card.dataset.localization=waiting?'awaiting':'available';card.setAttribute('aria-labelledby','patch-note-title');
 const title=node('h2',t('이번 패치 노트'));title.id='patch-note-title';
 card.append(title);
 if(waiting)card.append(external(t('공식 패치노트 ↗'),officialRecordLink(latest,lang),'patch-latest-source'));
 card.append(node('p',r.publishedDate.replaceAll('-','.')+(available?' · '+local.officialTitle:''),'patch-note-date'),node('p',t('patch.source.49bef30f3a',{0:r.facts.length,1:r.coverage.directionPending,2:r.review.length}),'patch-note-summary'));
 if(!available)card.append(node('p',t('patch.source.awaiting'),'patch-note-official-title'));else if(local.status==='partial')card.append(node('p',t('patch.source.awaiting'),'patch-note-official-title'));
 const season=r.systems.find(s=>s.category==='season'),seasonLocal=season&&localizedSourceFact(season,lang);
 if(seasonLocal)card.append(node('p',seasonLocal.section,'patch-note-official-title'));
 const details=node('details');details.append(node('summary',t('patch.source.d93e32effe')));
 for(const mode of ['live-5v5','live-6v6','stadium']){
  const facts=r.facts.filter(f=>f.gameMode===mode);if(!facts.length)continue;
  const group=node('details');group.dataset.mode=mode;group.append(node('summary',`${({'live-5v5':t('일반 라이브 5v5'),'live-6v6':'6v6',stadium:t('patch.source.8671a3c672')})[mode]} · ${facts.length}`));
  for(const key of new Set(facts.map(f=>f.heroKey))){const entries=facts.filter(f=>f.heroKey===key),hero=node('details');hero.dataset.heroKey=key;hero.append(node('summary',heroName(entries[0])+' · '+entries.length));for(const c of entries)hero.append(sourceFactItem(c));group.append(hero);}details.append(group);
 }
 if(r.systems.length){const group=node('details');group.append(node('summary',t('patch.source.0692e53c73')));let shown=0;
  for(const c of r.systems){const item=localizedSourceFact(c,lang);if(!item)continue;shown++;group.append(node('h3',item.section??c.section),node('p',excerpt(item.text)),external(t('patch.source.localLink'),item.sourceUrl));}
  if(!shown)group.append(node('p',t('patch.source.generalPending')));details.append(group);
 }
 if(r.review.length){const group=node('details');group.append(node('summary',t('patch.source.e0c11262ad',{0:r.review.length})));for(const c of r.review)group.append(node('p',c.heroKey??c.heroName??t('patch.source.ability')));details.append(group);}
 if(details.children.length>1)card.append(details);
 card.append(external(t('공식 패치노트 ↗'),officialRecordLink(r,lang),'patch-note-link'));
 if(!available&&r.sources.some(s=>s.locale==='en-us'))card.append(external(t('patch.source.englishLink'),officialRecordLink(r,'en'),'patch-note-english-link'));
 card.append(node('small',t('patch.source.84f060c9b7'),'patch-note-info'),node('small',t('patch.source.1aa5484c16')+r.collectedAt));return card;
}
