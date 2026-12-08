import {node,m,matchButton} from './heroMatchCommon.js';
export function revealAllowed(win){return !win.matchMedia?.('(prefers-reduced-motion: reduce)').matches&&!win.navigator.connection?.saveData&&!/^(slow-2g|2g)$/.test(win.navigator.connection?.effectiveType??'');}
/** Viewport portal: result DOM is committed behind opaque black, motion starts after release. */
export function createHeroMatchReveal({host,hero,clipPromise,onPrepare=()=>{},onReveal=()=>{},onComplete,window:win=host.ownerDocument.defaultView}){
 const doc=host.ownerDocument,view=node('section',undefined,'match-ultimate-reveal'),black=node('div',undefined,'match-reveal-black'),skip=matchButton(m('skipReveal'),'reveal-skip');
 view.setAttribute('role','dialog');view.setAttribute('aria-modal','true');view.setAttribute('aria-label',m('ultimatePreview'));black.setAttribute('aria-hidden','true');view.append(black,skip);doc.body.append(view);
 const scroll={x:win.scrollX,y:win.scrollY},body=doc.body,old={position:body.style.position,top:body.style.top,left:body.style.left,width:body.style.width,overflow:body.style.overflow};
 Object.assign(body.style,{position:'fixed',top:`-${scroll.y}px`,left:`-${scroll.x}px`,width:'100%',overflow:'hidden'});
 const backgrounds=[...body.children].filter(e=>e!==view&&!['SCRIPT','STYLE'].includes(e.tagName)).map(e=>({el:e,inert:e.inert}));for(const b of backgrounds)b.el.inert=true;
 let disposed=false,finishing=false,ended=false,opaque=false,prepared=false,video=null,backdrop=null,loadTimer=null,stallTimer=null;const timers=new Set(),listeners=[];
 const listen=(el,type,fn)=>{el.addEventListener(type,fn);listeners.push(()=>el.removeEventListener(type,fn));};
 const later=(fn,ms)=>{const id=win.setTimeout(()=>{timers.delete(id);fn();},ms);timers.add(id);return id;};
 const cancel=id=>{win.clearTimeout(id);timers.delete(id);};
 const stopMedia=()=>{if(backdrop){backdrop.pause();backdrop.removeAttribute('src');backdrop.load();backdrop.remove();backdrop=null;}if(video){video.pause();video.removeAttribute('src');video.load();video.remove();video=null;}};
 const release=()=>{if(disposed)return;disposed=true;for(const id of timers)win.clearTimeout(id);timers.clear();for(const off of listeners)off();stopMedia();view.remove();for(const b of backgrounds)b.el.inert=b.inert;Object.assign(body.style,old);if(win.scrollX!==scroll.x||win.scrollY!==scroll.y)win.scrollTo({left:scroll.x,top:scroll.y,behavior:'instant'});};
 const prepare=()=>{if(!prepared){prepared=true;try{return onPrepare();}catch{return null;}}};
 const complete=()=>{if(disposed)return;release();onComplete();};
 const commitWhenBlack=()=>{if(disposed||prepared||!ended||!opaque)return;const ready=prepare();stopMedia();view.dataset.phase='result-preparing';let released=false;const reveal=()=>{if(disposed||released)return;released=true;cancel(deadline);view.dataset.phase='result-ready';later(()=>{if(disposed)return;onReveal();view.classList.add('is-releasing');later(complete,240);},32);};const deadline=later(reveal,1200);if(ready&&typeof ready.then==='function')Promise.resolve(ready).then(reveal,reveal);else reveal();};
 const fadeToBlack=ms=>{if(disposed||finishing)return;finishing=true;cancel(loadTimer);cancel(stallTimer);view.dataset.phase='blackout';black.style.transitionDuration=ms+'ms';view.classList.add('is-ending');later(()=>{if(disposed)return;opaque=true;black.style.transitionDuration='0ms';black.style.opacity='1';commitWhenBlack();},ms);};
 const finish=(immediate=false)=>{if(disposed)return;if(immediate){ended=true;opaque=true;finishing=true;cancel(loadTimer);cancel(stallTimer);view.classList.add('is-ending');black.style.transitionDuration='0ms';black.style.opacity='1';commitWhenBlack();return;}ended=true;if(!finishing)fadeToBlack(500);commitWhenBlack();};
 listen(skip,'click',()=>finish(true));listen(view,'keydown',e=>{if(e.key==='Escape'){e.preventDefault();finish(true);}if(e.key==='Tab'){e.preventDefault();skip.focus({preventScroll:true});}});
 listen(doc,'visibilitychange',()=>{if(doc.hidden)finish(true);});const reduced=win.matchMedia?.('(prefers-reduced-motion: reduce)');if(reduced?.addEventListener)listen(reduced,'change',()=>{if(reduced.matches)finish(true);});
 skip.focus({preventScroll:true});view.dataset.phase='loading';loadTimer=later(()=>finish(true),8000);
 Promise.resolve(clipPromise).then(clip=>{
  if(disposed||finishing)return;if(!clip||clip.heroKey!==hero.key){finish(true);return;}
  video=node('video');const media=video;media.muted=true;media.defaultMuted=true;media.playsInline=true;media.loop=false;media.controls=false;media.preload='auto';media.setAttribute('playsinline','');media.setAttribute('muted','');media.setAttribute('aria-hidden','true');if(clip.poster)media.poster=clip.poster;
  view.style.setProperty('--reveal-focal',clip.mobilePosition??'50% 50%');view.prepend(media);
  const framing=()=>{if(disposed||finishing)return;const wide=clip.mobileFraming==='wide'&&win.innerWidth/win.innerHeight<.75;view.classList.toggle('uses-wide-framing',wide);if(wide&&!backdrop){backdrop=node('video');backdrop.className='match-reveal-backdrop';backdrop.muted=true;backdrop.defaultMuted=true;backdrop.playsInline=true;backdrop.loop=false;backdrop.setAttribute('aria-hidden','true');backdrop.setAttribute('playsinline','');backdrop.src=clip.url;view.prepend(backdrop);}if(wide&&backdrop&&view.classList.contains('is-playing'))Promise.resolve(backdrop.play()).catch(()=>{});else if(!wide&&backdrop)backdrop.pause();};framing();listen(win,'resize',framing);
  let started=false;const play=()=>{if(disposed||finishing||started)return;started=true;try{Promise.resolve(media.play()).catch(()=>finish(true));}catch{finish(true);}};
  listen(media,'loadedmetadata',play);listen(media,'playing',()=>{if(disposed||finishing)return;cancel(loadTimer);cancel(stallTimer);view.classList.add('is-playing');view.dataset.phase='playing';framing();});
  // A stalled connection is bounded, but normal playback is never cut to a fixed duration.
  listen(media,'waiting',()=>{cancel(stallTimer);stallTimer=later(()=>finish(true),8000);});
  listen(media,'timeupdate',()=>{const remaining=media.duration-media.currentTime;if(!disposed&&!finishing&&Number.isFinite(remaining)&&remaining>0&&remaining<=1.2)fadeToBlack(Math.max(300,remaining*1000));});
  listen(media,'ended',()=>finish());listen(media,'error',()=>finish(true));media.src=clip.url;
 }).catch(()=>finish(true));
 return {element:view,skip:()=>finish(true),destroy:release};
}
