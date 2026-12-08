import {createHeroMatchFrameMotion} from '../views/heroMatchFrameMotion.js';
import {HERO_MATCH_VERSION} from '../domain/heroMatch.js';
import {createHeroUltimateRevealService} from '../services/heroUltimateRevealService.js';
import {createHeroMatchReveal,revealAllowed} from '../views/heroMatchReveal.js';
import {createHeroMatchStageMotion} from '../views/heroMatchStageMotion.js';
import {createHeroMatchModel} from '../models/heroMatchModel.js';
import {createHeroMatchService} from '../services/heroMatchService.js';
import {heroMatchShareURL,downloadHeroMatchCard} from '../services/heroMatchShare.js';
import {renderHeroMatchStart} from '../views/heroMatchStartView.js';
import {renderHeroMatchQuestion,updateHeroMatchQuestion,updateHeroMatchSelection} from '../views/heroMatchQuestionView.js';
import {createHeroMatchQuestionMotion} from '../views/heroMatchQuestionMotion.js';
import {createHeroMatchResultMotion,prepareHeroMatchResultImage} from '../views/heroMatchResultMotion.js';
import {renderHeroMatchResult} from '../views/heroMatchResultView.js';
import {renderHeroMatchGlobal,countrySelect} from '../views/heroMatchGlobalView.js';
import {node,m,l,matchButton} from '../views/heroMatchCommon.js';
import {getLanguage} from '../i18n/i18n.js';
import {localizedURL,routeHash} from '../i18n/routes.js';
import {createFavoritesStorage} from '../storage/favoritesStorage.js';
export function createHeroMatchController({root,heroModel,model=createHeroMatchModel(),service=createHeroMatchService(),favorites=createFavoritesStorage(),heroDetails,revealService=createHeroUltimateRevealService({heroDetails})}={}){
 let shareInFlight=null,pausedAnalysis=false,revealMotion=null,revealGeneration=0,pendingReveal=null,revealPreparing=false;
 const clearReveal=()=>{++revealGeneration;revealMotion?.destroy();revealMotion=null;pendingReveal=null;};
 let frameMotion=null,stageMotion=null,questionMotion=null,resultMotion=null,resultKey='',lastAnimatedResult='';
 let active=false,lastCode=null,language=getLanguage(),analysisTimer=null,submissionGeneration=0,statsGeneration=0,disposed=false,stats={version:HERO_MATCH_VERSION,status:'loading',country:'all',tab:'heroes',data:null},consent=false,country='ZZ',submission='idle',challenge=null;
 const screen=node('div'),global=node('div');root.replaceChildren(screen,global);const state=model.state;
 const focusTitle=()=>{const heading=screen.querySelector('h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}};
 function renderGlobal(){if(active&&['start','result'].includes(state.stage))global.replaceChildren(renderHeroMatchGlobal(stats));}
 async function loadStats(){const token=++statsGeneration,version=state.result?.version??state.version;stats={...stats,version,status:'loading',data:null};renderGlobal();try{const data=await service.stats(stats.country,version);if(token!==statsGeneration||disposed)return;stats={...stats,status:data.status==='unconfigured'?'unconfigured':'ready',data:data};}catch{if(token!==statsGeneration||disposed)return;stats={...stats,status:'error',data:null};}renderGlobal();}
 function contribution(){const box=node('section',undefined,'match-consent');box.append(node('h2',m('privacy')),node('p',m('privacyNote'),'match-disclaimer'));const label=node('label',undefined,'match-consent-label'),input=node('input');input.type='checkbox';input.id='match-consent';input.checked=consent;label.append(input,node('span',m('consent')));const countryLabel=node('label',m('country'));countryLabel.htmlFor='match-submit-country';const select=countrySelect({id:'match-submit-country',value:country,world:false,infer:true});const button=matchButton(m(submission==='ready'?'submitted':submission==='loading'?'submitting':'submit'),'submit');button.disabled=!consent||!service.configured||state.shared||submission==='ready'||submission==='loading';const status=node('p',!service.configured?m('unavailable'):submission==='error'?m('submitError'):'','match-disclaimer');status.setAttribute('role','status');const captcha=node('div');captcha.id='match-captcha';box.append(label,countryLabel,select,button,captcha,status);return box;}
 function updateTier(){const el=root.querySelector('.match-tier');if(!el||!state.result)return;const current=heroModel.heroByKey?.(state.result.top[0].hero.key);el.textContent=`${m('tier')}: ${current?.tier??m('tierUnavailable')} · ${m('tierNote')}`;}
 function render(){if(!active||revealMotion&&!revealPreparing)return;
  const key=state.result?getLanguage()+':'+state.result.version+':'+state.answers.join(''):'';
  if(state.stage==='result'&&key===resultKey&&screen.querySelector('.match-result')){screen.querySelector('.match-result-contribution').replaceChildren(contribution());updateTier();return;}
  frameMotion?.destroy();frameMotion=null;questionMotion?.cancel();questionMotion=null;resultMotion?.destroy();resultMotion=null;stageMotion?.destroy();stageMotion=null;challenge?.();challenge=null;
  // Move the shared statistics node out before replacing a result subtree.
  root.append(global);const view=state.stage==='start'?renderHeroMatchStart(state):state.stage==='question'?renderHeroMatchQuestion(state):state.stage==='result'?renderHeroMatchResult(state,heroModel):node('div',m('analyzing'),'match-analyzing');if(state.stage==='analyzing'){view.replaceChildren(node('span','◇','match-analysis-indicator'),node('h1',m('analyzing')),node('p',m('analyzingNote')));view.setAttribute('role','status');}if(state.stage==='result')resultMotion=createHeroMatchResultMotion(view,{animate:lastAnimatedResult!==state.result.version+':'+state.answers.join(''),defer:revealPreparing});screen.replaceChildren(view);
  if(state.stage==='start')stageMotion=createHeroMatchStageMotion(view);
  if(state.stage==='question'){questionMotion=createHeroMatchQuestionMotion(view);frameMotion=createHeroMatchFrameMotion(view);}
  resultKey=state.stage==='result'?key:'';
  if(state.stage==='result'){view.querySelector('.match-result-contribution').append(contribution());view.querySelector('.match-result-global-slot').append(global);if(stats.version!==state.result.version)loadStats();if(!revealPreparing)lastAnimatedResult=state.result.version+':'+state.answers.join('');}
  if(!state.available)screen.append(node('p',m('localStorage'),'match-disclaimer'));global.hidden=!['start','result'].includes(state.stage);renderGlobal();updateTier();
 }
 function closeLeave(resume=true){const dialog=root.querySelector('.match-leave-dialog');if(!dialog)return;dialog.close?.();dialog.remove();if(pausedAnalysis&&resume&&active&&state.stage==='analyzing')analysisTimer=setTimeout(()=>{completeAnalysis();},650);pausedAnalysis=false;screen.querySelector('[data-match-action=quiz-home]')?.focus({preventScroll:true});}
 function showLeave(){if(root.querySelector('.match-leave-dialog'))return;if(state.stage==='analyzing'){clearTimeout(analysisTimer);analysisTimer=null;pausedAnalysis=true;}const dialog=node('dialog',undefined,'match-leave-dialog'),title=node('h2',m('leaveTitle'));title.id='match-leave-title';dialog.setAttribute('aria-labelledby',title.id);dialog.append(title,node('p',m('leaveNote')),matchButton(m('leaveCancel'),'leave-cancel'),matchButton(m('leaveConfirm'),'leave-confirm','match-primary'));dialog.addEventListener('cancel',event=>{event.preventDefault();closeLeave();});root.append(dialog);if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');dialog.querySelector('button').focus();}
 function home({start=false}={}){clearReveal();closeLeave(false);questionMotion?.cancel();clearTimeout(analysisTimer);analysisTimer=null;++submissionGeneration;challenge?.();challenge=null;model.reset();lastCode=null;submission='idle';consent=false;country='ZZ';resultKey='';lastAnimatedResult='';if(start)model.start();const target=localizedURL('#/find-your-hero',getLanguage(),import.meta.env?.BASE_URL??'/');if(window.location.pathname+window.location.hash!==target){const url=new URL(target,window.location.href);url.search=window.location.search;window.history.replaceState(null,'',url);window.dispatchEvent(new window.HashChangeEvent('hashchange'));}render();focusTitle();if(window.scrollY>0)window.scrollTo({top:0,left:0,behavior:'instant'});if(!start)loadStats();}
 function requestHome(){if(revealMotion){home();return;}if(['question','analyzing'].includes(state.stage)){questionMotion?.cancel();showLeave();}else if(state.stage!=='start')home();}
 const menuClick=event=>{if(!active||disposed||event.defaultPrevented||event.button>0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;if(!/^#\/find-your-hero(?:\/result\/(?:v11-)?[0-3]{16})?$/.test(routeHash(window.location,import.meta.env?.BASE_URL??'/')))return;const link=event.target.closest('.main-menu a[data-main-menu="find-hero"],.site-header a.desktop-header-link[href="#/find-your-hero"]');if(!link||link.target||link.hasAttribute('download'))return;event.preventDefault();event.stopPropagation();requestHome();};
 function completeAnalysis(){analysisTimer=null;if(!active||disposed||state.stage!=='analyzing')return;if(!revealAllowed(window)){model.finish();render();focusTitle();return;}const token=++revealGeneration;global.hidden=true;revealMotion=createHeroMatchReveal({host:screen,hero:state.result.top[0].hero,clipPromise:pendingReveal,onPrepare:()=>{if(token!==revealGeneration||disposed||!active)return;revealPreparing=true;try{model.finish();render();}finally{revealPreparing=false;}return prepareHeroMatchResultImage(screen);},onReveal:()=>{if(token!==revealGeneration||disposed||!active)return;resultMotion?.start();lastAnimatedResult=state.result.version+':'+state.answers.join('');},onComplete:()=>{if(token!==revealGeneration||disposed||!active)return;revealMotion=null;focusTitle();}});}

 function moveQuestion(direction){if(questionMotion?.busy)return;questionMotion?.move(()=>{const complete=direction<0?(model.previous(),false):model.next();if(state.stage==='question'){updateHeroMatchQuestion(screen.querySelector('.match-question'),state);focusTitle();}else{render();focusTitle();}if(complete){pendingReveal=revealAllowed(window)?revealService.get(state.result.top[0].hero.key).catch(()=>null):null;const finish=()=>completeAnalysis();if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)finish();else analysisTimer=setTimeout(finish,650);}},direction);}
 async function turnstile(){
  const key=import.meta.env?.VITE_HERO_MATCH_TURNSTILE_SITE_KEY;
  if(!key){if(service.local===true||/^https?:\/\/(localhost|127\.0\.0\.1)(?::\d+)?\/?$/.test(import.meta.env?.VITE_HERO_MATCH_API??''))return '';throw Error('Bot protection not configured');}
  if(!window.turnstile){await new Promise((resolve,reject)=>{
   let script=document.querySelector('script[data-match-turnstile]'),done=false;const created=!script;if(!script){script=node('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.dataset.matchTurnstile='';}
   const finish=error=>{if(done)return;done=true;clearTimeout(timer);challenge=null;script.removeEventListener('load',loaded);script.removeEventListener('error',failed);if(error){script.remove();reject(error);}else resolve();};
   const loaded=()=>finish(window.turnstile?null:Error('Challenge unavailable')),failed=()=>finish(Error('Challenge unavailable')),timer=setTimeout(()=>finish(Error('Challenge timeout')),8000);
   challenge=()=>finish(Error('Challenge canceled'));script.addEventListener('load',loaded,{once:true});script.addEventListener('error',failed,{once:true});if(created)document.head.append(script);
  });}
  return new Promise((resolve,reject)=>{const host=root.querySelector('#match-captcha');let widget,done=false;const finish=(value,error)=>{if(done)return;done=true;clearTimeout(timer);challenge=null;if(widget!==undefined)window.turnstile.remove(widget);error?reject(error):resolve(value);};const timer=setTimeout(()=>finish('',Error('Challenge timeout')),120000);challenge=()=>finish('',Error('Challenge canceled'));widget=window.turnstile.render(host,{sitekey:key,theme:'dark',action:'hero-match',callback:token=>finish(token),'error-callback':()=>finish('',Error('Challenge failed')),'expired-callback':()=>finish('',Error('Challenge expired'))});});
 }
 async function share(action,trigger){
  const result=state.result;if(!result||shareInFlight?.result===result)return;
  const request={result},url=heroMatchShareURL(state.answers,{version:result.version}),region=trigger?.closest('.match-result-action-area')?'top':'bottom';shareInFlight=request;
  const current=()=>!disposed&&active&&state.result===result;
  const status=(key,kind)=>{if(!current())return;for(const el of root.querySelectorAll('[data-match-share-status]')){el.setAttribute('aria-live',el.dataset.matchShareStatus===region?'polite':'off');el.dataset.shareState=kind;el.textContent=m(key);}};
  const alternatives=()=>{if(current())for(const el of root.querySelectorAll('[data-match-share-fallback]'))el.hidden=false;};
  const buttons=[...root.querySelectorAll('[data-match-action=share],[data-match-action=copy],[data-match-action=download]')];for(const b of buttons)b.disabled=true;
  status('shareBusy','pending');
  try{
   if(action==='download'){await downloadHeroMatchCard(result,url);status('savedCard','success');}
   else if(action==='share'){
    // Keep the native call on the original click stack: no timer, fetch, or image export first.
    if(typeof navigator.share!=='function'){alternatives();status('shareUnavailable','fallback');return;}
    await navigator.share({title:'HOW · '+m('result')+' · '+l(result.top[0].hero.name),text:l(result.top[0].hero.name)+' · '+result.top[0].score.toFixed(1)+'% · Hero Match v'+result.version,url});status('shareSuccess','success');
   }else{
    await navigator.clipboard.writeText(url);status('copied','success');
   }
  }catch(error){
   if(error.name==='AbortError'){status('shareCancelled','cancelled');}
   else{status(action==='download'?'imageFailed':action==='share'&&typeof navigator.share==='function'?'shareFailed':'copyFailed','error');alternatives();if(current()&&action!=='download')for(const input of root.querySelectorAll('[data-match-share-url]')){input.hidden=false;input.value=url;}}
  }finally{if(shareInFlight===request)shareInFlight=null;for(const b of buttons)if(b.isConnected)b.disabled=false;}
 }

 const click=async event=>{
  const tab=event.target.closest('[data-match-stats-tab]');if(tab){stats.tab=tab.dataset.matchStatsTab;renderGlobal();return;}
  const button=event.target.closest('[data-match-action]');if(!button||button.disabled)return;const action=button.dataset.matchAction;
  if(action==='quiz-home'){requestHome();return;}
  if(action==='leave-cancel'){closeLeave();return;}if(action==='leave-confirm'){home();return;}
  if(['answer','previous','next'].includes(action)&&questionMotion?.busy)return;
  if(action==='answer'){model.answer(Number(button.dataset.answer));frameMotion?.pulse();updateHeroMatchSelection(screen.querySelector('.match-question'),state);button.focus({preventScroll:true});return;}
  if(action==='start'){model.start();render();focusTitle();}
  if(action==='previous')moveQuestion(-1);
  if(action==='next')moveQuestion(1);
  if(action==='restart')home({start:true});
  if(action==='favorite'){const key=button.dataset.heroKey;heroModel.state.favorites.has(key)?heroModel.state.favorites.delete(key):heroModel.state.favorites.add(key);favorites.save(heroModel.state.favorites);const count=document.querySelector('#favorite-count');if(count)count.textContent=heroModel.state.favorites.size;button.textContent=m(heroModel.state.favorites.has(key)?'saved':'favorite');button.setAttribute('aria-pressed',String(heroModel.state.favorites.has(key)));updateTier();}
  if(['copy','share','download'].includes(action))await share(action,button);
  if(action==='submit'&&consent&&!state.shared&&submission!=='loading'&&submission!=='ready'){
   const request=++submissionGeneration;submission='loading';render();try{const token=await turnstile();if(!active||disposed||!consent||request!==submissionGeneration)return;await service.submit({version:state.result.version,answers:state.answers,resultId:state.resultId,hero:state.result.top[0].hero,country:country==='infer'?'ZZ':country,countryMode:country==='infer'?'infer':'manual',token});if(request!==submissionGeneration)return;submission='ready';}catch{if(request!==submissionGeneration)return;submission='error';}render();
  }
 };
 const change=event=>{if(event.target.id==='match-stats-country'){stats.country=event.target.value;loadStats();}if(event.target.id==='match-consent'){consent=event.target.checked;const button=root.querySelector('[data-match-action="submit"]');button.disabled=!consent||!service.configured||state.shared||submission==='ready'||submission==='loading';}if(event.target.id==='match-submit-country')country=event.target.value;};
 const keydown=event=>{const option=event.target.closest('[data-answer]');if(!option||questionMotion?.busy||!['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(event.key))return;event.preventDefault();const index=(Number(option.dataset.answer)+(['ArrowRight','ArrowDown'].includes(event.key)?1:3))%4;model.answer(index);frameMotion?.pulse();updateHeroMatchSelection(screen.querySelector('.match-question'),state);screen.querySelector(`[data-answer="${index}"]`).focus({preventScroll:true});};
 root.addEventListener('click',click);root.addEventListener('change',change);root.addEventListener('keydown',keydown);
 root.ownerDocument.addEventListener('click',menuClick,true);
 return {state,setActive(value){if(active===value)return;active=value;if(active){render();if(state.stage==='start'||state.stage==='result'&&['loading','error'].includes(stats.status))loadStats();}else{clearReveal();frameMotion?.destroy();frameMotion=null;pausedAnalysis=false;root.querySelector('.match-leave-dialog')?.remove();questionMotion?.cancel();resultMotion?.destroy();stageMotion?.destroy();stageMotion=null;++submissionGeneration;++statsGeneration;clearTimeout(analysisTimer);analysisTimer=null;challenge?.();challenge=null;if(state.stage==='analyzing')model.finish();if(submission==='loading')submission='error';}},setRoute(code){let changed=false;if(code&&code!==lastCode){clearReveal();++submissionGeneration;try{model.shared(code);lastCode=code;submission='idle';consent=false;changed=true;}catch{model.reset();changed=true;}}if(language!==getLanguage()||changed){language=getLanguage();render();}updateTier();},refreshLanguage(){revealMotion?.skip();language=getLanguage();render();},destroy(){clearReveal();frameMotion?.destroy();questionMotion?.cancel();resultMotion?.destroy();stageMotion?.destroy();stageMotion=null;disposed=true;root.ownerDocument.removeEventListener('click',menuClick,true);++submissionGeneration;++statsGeneration;clearTimeout(analysisTimer);challenge?.();root.removeEventListener('click',click);root.removeEventListener('change',change);root.removeEventListener('keydown',keydown);root.replaceChildren();}};
}
