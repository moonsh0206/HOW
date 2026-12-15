// Automatic browsing is independent of collection, price data and page motion.
export function createShopCarousel({track,toggle,active=false,paused=false,delay=3000,onPause=()=>{},win=track.ownerDocument.defaultView}={}){
 const doc=track.ownerDocument,host=track.parentElement;
 const motion=win.matchMedia?.('(prefers-reduced-motion: reduce)');
 let timer=null,resumeTimer=null,focusTimer=null,hovered=false,cooldown=false,visible=!win.IntersectionObserver,destroyed=false;
 const overflow=()=>track.scrollWidth>track.clientWidth+3;
 const focused=()=>host.contains(doc.activeElement)&&doc.activeElement.matches(':focus-visible');
 function schedule(){
  win.clearTimeout(timer);timer=null;
  toggle.disabled=!!motion?.matches||!overflow();
  if(!destroyed&&active&&visible&&!doc.hidden&&!motion?.matches&&!paused&&!hovered&&!cooldown&&!focused()&&overflow())timer=win.setTimeout(step,delay);
 }
 function step(){
  timer=null;if(destroyed)return;
  const cards=track.children,first=cards[0]?.getBoundingClientRect(),second=cards[1]?.getBoundingClientRect();
  const stride=second?second.left-first.left:track.clientWidth;
  if(track.scrollLeft+track.clientWidth>=track.scrollWidth-3){
   track.scrollTo({left:0,behavior:'instant'});
   track.animate?.([{opacity:.65},{opacity:1}],{duration:180,easing:'ease-out'});
  }else track.scrollBy({left:stride,behavior:'smooth'});
  schedule();
 }
 const enter=event=>{if(event.pointerType==='touch')return;hovered=true;schedule();},leave=()=>{hovered=false;schedule();};
 const focusIn=()=>schedule(),focusOut=()=>{win.clearTimeout(focusTimer);focusTimer=win.setTimeout(schedule,0);};
 function manual(){cooldown=true;win.clearTimeout(resumeTimer);resumeTimer=win.setTimeout(()=>{cooldown=false;schedule();},10000);schedule();}
 const control=event=>{if(event.target.closest('[data-shop-step]'))manual();};
 const pause=()=>{paused=!paused;onPause(paused);schedule();};
 toggle.addEventListener('click',pause);track.addEventListener('pointerenter',enter);track.addEventListener('pointerleave',leave);track.addEventListener('pointerdown',manual,{passive:true});
 host.addEventListener('focusin',focusIn);host.addEventListener('focusout',focusOut);host.addEventListener('click',control);doc.addEventListener('visibilitychange',schedule);motion?.addEventListener?.('change',schedule);
 const observer=win.IntersectionObserver?new win.IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting&&entries[0].intersectionRatio>=.15;schedule();},{threshold:[0,.15]}):null;observer?.observe(track);
 schedule();
 return {setActive(value){active=!!value;schedule();},refresh:schedule,destroy(){destroyed=true;win.clearTimeout(timer);win.clearTimeout(resumeTimer);win.clearTimeout(focusTimer);observer?.disconnect();toggle.removeEventListener('click',pause);track.removeEventListener('pointerenter',enter);track.removeEventListener('pointerleave',leave);track.removeEventListener('pointerdown',manual);host.removeEventListener('focusin',focusIn);host.removeEventListener('focusout',focusOut);host.removeEventListener('click',control);doc.removeEventListener('visibilitychange',schedule);motion?.removeEventListener?.('change',schedule);}};
}
