import {node} from './dom.js';
import {t,formatLocale,getLanguage} from '../i18n/i18n.js';
import {liveEvent,eventCountdown,eventElapsed} from '../models/dashboardLiveModel.js';
import {createSeasonSymbol} from './seasonSymbol.js';
import {seasonSymbolKey} from '../data/seasonSymbols.js';
export function createCompetitiveEventView(host){
 let key='',clock=null,banner=null,active=false;
 return {render(data,now){
  const event=liveEvent(data,now),theme={seasonNumber:event?.seasonNumber??data?.competitiveSeason?.seasonNumber,newHeroKey:data?.competitiveSeason?.newHeroKey};
  const metadata=data?.competitiveSeason,themeName=metadata?.themeNames?.[getLanguage()]??metadata?.themeNames?.en;
  const colors=['primary','secondary','highlight'].map(k=>/^#[0-9a-f]{6}$/i.test(metadata?.themeColors?.[k]??'')?metadata.themeColors[k]:null);
  const next=JSON.stringify([formatLocale(),event?.kind,event?.featured,event?.seasonNumber,event?.sourceUrl,seasonSymbolKey(theme),themeName,colors]);
  host.hidden=!event;
  if(!event){if(key!==next)host.replaceChildren();key=next;clock=null;banner=null;return;}
  if(key!==next){key=next;host.replaceChildren();
   banner=node('aside',undefined,'dashboard-live-banner live-'+event.kind+(event.featured?' live-season-start':''));banner.dataset.active=String(active);
   colors.forEach((color,i)=>{if(color)banner.style.setProperty('--season-theme-'+['primary','secondary','highlight'][i],color);});
   const icon=createSeasonSymbol(theme,host.ownerDocument);
   const copy=node('div',undefined,'event-copy'),label=node('span',event.kind==='drive'?'COMPETITIVE DRIVE':event.featured?'NEW COMPETITIVE SEASON':'COMPETITIVE SEASON','live-eyebrow');
   const heading=node('strong',event.kind==='drive'?t('live.drive'):t('live.currentSeason',{number:event.seasonNumber}),'event-heading');heading.setAttribute('aria-live','polite');
   copy.append(label,heading);
   if(event.kind==='season'&&typeof themeName==='string'&&themeName.trim())copy.append(node('span',themeName,'event-theme'));
   clock=node('time',undefined,'live-countdown');clock.setAttribute('aria-live','off');copy.append(clock);
   const source=node('a','↗','event-source');source.href=event.sourceUrl;source.target='_blank';source.rel='noopener noreferrer';source.setAttribute('aria-label',t('live.officialSource'));source.title=t('live.officialSource');
   const flames=node('span',undefined,'event-flames');flames.setAttribute('aria-hidden','true');for(let i=0;i<4;i++){const flame=node('i');flame.style.setProperty('--flame-index',i);flames.append(flame);}
   const sparks=node('span',undefined,'event-sparks');sparks.setAttribute('aria-hidden','true');for(let i=0;i<6;i++){const spark=node('i');spark.style.setProperty('--spark-index',i);sparks.append(spark);}
   banner.append(flames,sparks,icon,copy,source);host.append(banner);
  }
  const elapsed=event.kind==='season'?eventElapsed(event.startAt,now):null;
  clock.dataset.mode=event.kind==='drive'?'countdown':'elapsed';
  if(event.kind==='drive'){clock.dateTime=event.endAt;clock.textContent=t('live.countdown',eventCountdown(event.endAt,now));clock.title=new Date(event.endAt).toLocaleString(formatLocale(),{timeZone:'Asia/Seoul'})+' KST';}
  else if(elapsed){clock.dateTime=event.startAt;clock.textContent=t('live.elapsed',elapsed);clock.title=t('live.startedAt',{time:new Date(event.startAt).toLocaleString(formatLocale(),{timeZone:'Asia/Seoul'})+' KST'});}
  else{clock.removeAttribute('datetime');clock.textContent=t('live.startPending');clock.removeAttribute('title');}
 },setActive(value){active=!!value;if(banner)banner.dataset.active=String(active);},destroy(){host.replaceChildren();key='';clock=null;banner=null;}};
}
