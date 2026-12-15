import {node} from './dom.js';
import {t,formatLocale} from '../i18n/i18n.js';
import {liveEvent,remainingParts} from '../models/dashboardLiveModel.js';
import {shopItems,shopStale,httpsURL} from '../models/shopModel.js';
import {createDashboardFeedsService} from '../services/dashboardFeedsService.js';

export function createDashboardLiveView({eventHost,shopHost,service=createDashboardFeedsService(),now=Date.now,doc=eventHost.ownerDocument}={}){
 let active=false,destroyed=false,timer=null,events=null,shop=null,loading=false,lastLoad=-Infinity,eventKey='',shopKey='',resizeObserver=null,updateNav=()=>{};
 function render(){
  if(destroyed)return;
  const current=now(),event=liveEvent(events,current),parts=event?remainingParts(event.endAt,current):null;
  const next=JSON.stringify([formatLocale(),event,parts]);
  if(eventKey!==next){eventKey=next;eventHost.replaceChildren();eventHost.hidden=!event;
   if(event){const banner=node('aside',undefined,'dashboard-live-banner live-'+event.kind);banner.setAttribute('aria-label',t('live.'+event.kind));
    banner.append(node('span',event.kind==='drive'?'COMPETITIVE DRIVE LIVE':'NEW COMPETITIVE SEASON','live-eyebrow'),node('strong',t('live.'+event.kind)));
    if(event.title||event.seasonNumber)banner.append(node('span',event.title??t('live.seasonNumber',{number:event.seasonNumber})));
    if(event.kind==='drive'){const countdown=node('span',t('live.remaining',parts),'live-countdown');banner.append(countdown);}
    const date=value=>new Date(value).toLocaleString(formatLocale(),{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
    banner.title=date(event.startAt)+' – '+date(event.endAt)+' KST';eventHost.append(banner);
   }
  }
  const items=shopItems(shop,current),stale=shopStale(shop,current);
  const key=JSON.stringify([formatLocale(),items,stale,shop?.checkedAt]);
  for(const el of shopHost.querySelectorAll('[data-shop-until]'))el.textContent=t('live.remaining',remainingParts(el.dataset.shopUntil,current));
  if(key===shopKey)return;const scroll=shopHost.querySelector('.shop-track')?.scrollLeft??0;resizeObserver?.disconnect();shopKey=key;shopHost.replaceChildren();shopHost.hidden=!items.length;if(!items.length)return;
  const header=node('div',undefined,'shop-heading'),titles=node('div');titles.append(node('span','SHOP / LIVE','eyebrow'),node('h2',t('shop.title')));
  const controls=node('div',undefined,'shop-controls'),track=node('div',undefined,'shop-track');track.id='dashboard-shop-track';track.dataset.swipeIgnore='';track.tabIndex=0;track.setAttribute('aria-label',t('shop.title'));
  for(const [direction,glyph] of [[-1,'‹'],[1,'›']]){const b=node('button',glyph,'secondary-button');b.type='button';b.setAttribute('aria-label',t(direction<0?'shop.previous':'shop.next'));b.onclick=()=>track.scrollBy({left:direction*track.clientWidth,behavior:doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});controls.append(b);}
  header.append(titles,controls);shopHost.append(header,track);
  for(const item of items){
   const card=node('article',undefined,'shop-card'+(item.status?' shop-'+item.status:'')),art=node('div',undefined,'shop-art');
   // Images stay opt-in until the project has confirmed their usage rights.
   const placeholder=()=>art.replaceChildren(node('span','◇','shop-placeholder'),node('small',t('shop.skin')));
   const cardURL=httpsURL(item.images?.card),renderURL=httpsURL(item.images?.render);
   if(shop.imagesEnabled===true&&(cardURL||renderURL)){
    const img=node('img');img.src=cardURL??renderURL;img.alt='';img.loading='lazy';img.decoding='async';
    img.addEventListener('error',()=>{if(renderURL&&img.src!==renderURL)img.src=renderURL;else placeholder();});art.append(img);
   }else placeholder();
   card.append(art);if(item.status)card.append(node('span',t('shop.'+item.status),'shop-status'));
   const name=node('h3',item.name);name.title=item.name;card.append(name);
   const amount=item.price?.amount,currency=item.price?.currency;
   const price=value=>{if(typeof value!=='number'||!Number.isFinite(value)||!currency)return t('shop.priceUnknown');if(currency==='USD')return 'US$ '+value.toFixed(2);return new Intl.NumberFormat(formatLocale()).format(value)+' '+(currency==='Coins'?t('shop.coins'):currency);};
   const regular=item.price?.regular,discount=Number.isFinite(amount)&&Number.isFinite(regular)&&regular>amount&&amount>=0?Math.round((1-amount/regular)*100):null;
   const prices=node('div',undefined,'shop-prices');prices.append(node('strong',price(amount),'shop-price'));if(discount!==null)prices.append(node('s',price(regular)));card.append(prices);
   const detail=node('div',undefined,'shop-pricing-detail');
   if(discount!==null){card.classList.add('shop-sale');detail.append(node('span','−'+discount+'%','shop-discount'),node('small',t('shop.saving',{amount:price(regular-amount)})));}card.append(detail);
   const remain=node('small',undefined,'shop-until');if(item.availability?.until){remain.textContent=t('live.remaining',remainingParts(item.availability.until,current));remain.dataset.shopUntil=item.availability.until;remain.title=new Date(item.availability.until).toLocaleString(formatLocale(),{timeZone:'Asia/Seoul'})+' KST';}card.append(remain);
   const link=node('a',t('shop.official'),'shop-official');link.href=item.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';card.append(link);track.append(card);
  }
  track.scrollLeft=scroll;
  const buttons=[...controls.querySelectorAll('button')];for(const button of buttons)button.setAttribute('aria-controls',track.id);
  // Scroll snapping may leave the 2px track padding at either edge.
  updateNav=()=>{buttons[0].disabled=track.scrollLeft<=3;buttons[1].disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-3;};
  track.addEventListener('scroll',updateNav,{passive:true});
  if(doc.defaultView?.ResizeObserver){resizeObserver=new doc.defaultView.ResizeObserver(updateNav);resizeObserver.observe(track);}
  doc.defaultView?.requestAnimationFrame?.(updateNav);
  const footer=node('div',undefined,'shop-footer'),source=node('a','Data from itemshop.gg');source.href=shop.attribution.url;source.target='_blank';source.rel='noopener noreferrer';footer.append(node('span',t('shop.scopeShort')),source,node('small',t(stale?'shop.stale':'shop.observed',{time:new Date(shop.checkedAt).toLocaleString(formatLocale(),{timeZone:'Asia/Seoul'})})));shopHost.append(footer);
 }
 async function load(){if(loading||destroyed)return;loading=true;lastLoad=now();const [e,s]=await Promise.all([service.get('how-live-events.json'),service.get('shop/overwatch.json')]);if(!destroyed){events=e;if(s!==null)shop=s;render();}loading=false;}
 const tick=()=>{if(active&&!doc.hidden){render();if(now()-lastLoad>=300000)load();}};
 function schedule(){clearInterval(timer);timer=null;if(active&&!doc.hidden){render();timer=setInterval(tick,1000);timer.unref?.();}}
 doc.addEventListener('visibilitychange',schedule);
 eventHost.hidden=true;shopHost.hidden=true;
 return {translate:render,setActive(value){active=!!value;schedule();if(active){load();doc.defaultView?.requestAnimationFrame?.(()=>{if(!destroyed)updateNav();});}},destroy(){destroyed=true;clearInterval(timer);resizeObserver?.disconnect();doc.removeEventListener('visibilitychange',schedule);}};
}
