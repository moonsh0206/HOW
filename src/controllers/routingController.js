import {createHeroMatchController} from './heroMatchController.js';
import {createPageTransition} from '../views/pageTransition.js';
import {createMenuSwipe} from '../views/menuSwipe.js';
import {updateSEO} from '../i18n/seo.js';
import {routeHash,localizedURL} from '../i18n/routes.js';
import {getLanguage} from '../i18n/i18n.js';
import {syncCompactMain} from '../views/compactMainView.js';
import {createPlayerSearchController} from './playerSearchController.js';
import {createOverfastPlayerProvider} from '../services/overfastPlayerProvider.js';
import {playerPath,playerQuery} from '../models/playerModel.js';
import { createCounterService } from '../services/counterService.js';
import { HISTORY_METRICS } from '../models/pickHistoryModel.js';
import { statisticsQuery } from '../models/statisticsModel.js';
import { buildObservationTimeline } from '../models/patchHistoryModel.js';
import { CURRENT_STATISTICS_PATCH } from '../data/patchCatalog.js';
import { createSynergyService } from '../services/synergyService.js';
import {perkCardsForDetail} from '../models/perkSelectionModel.js';
import {createMainMenuView} from '../views/mainMenuView.js';
import {createBannerEntrance} from '../views/bannerEntrance.js';
import {createHeaderEntrance} from '../views/headerEntrance.js';
import {createHeroMapRecommendationController} from './heroMapRecommendationController.js';
export function parseRoute(hash) {
  if(hash==='#/find-your-hero')return {page:'find-hero'};
  const matchResult=/^#\/find-your-hero\/result\/((?:v11-)?[0-3]{16})$/.exec(hash);
  if(matchResult)return {page:'find-hero',code:matchResult[1]};
  const player=/^#\/players\/([^/?#]+)$/.exec(hash);
  if(player){try{const id=decodeURIComponent(player[1]);playerPath(id);return {page:'player',id};}catch{return {page:'not-found'};}}
  const match = /^#\/heroes\/([a-z0-9-]+)(?:\/(overview|abilities|perks))?$/.exec(hash);
  if (match) return { page: 'detail', key: match[1], tab: match[2] || 'overview' };
  if (['', '#', '#/', '#/dashboard'].includes(hash)) return { page: 'dashboard' };
  if (['#heroes', '#favorites', '#/tiers'].includes(hash)) return { page: 'list' };
  if(hash==='#/meta')return {page:'meta'};
  if(hash==='#/player-search')return {page:'player-search'};
  return { page: 'not-found' };
}
export function createRoutingController({ model, detailService, detailView, counterService = createCounterService(), historyService, mapStatisticsController, synergyService=createSynergyService(),perkStatisticsService,patchModel,playerProvider,dashboardController,heroMapService }) {
  let generation = 0, currentKey, route = parseRoute(routeHash(location,import.meta.env?.BASE_URL??'/'));
  const menuView=createMainMenuView(),scrollPositions=new Map();
  const bannerEntrance=createBannerEntrance(document.querySelector('#list-page .hero-banner'));
  const playerSearch=createPlayerSearchController({root:document.querySelector('#player-search-page'),provider:playerProvider??createOverfastPlayerProvider(),heroes:()=>model.state.heroes,heroDetails:detailService,onNavigate:id=>{location.hash=`/players/${encodeURIComponent(id)}`;}});
  const searchRoot=document.querySelector('#player-search-page');
  const searchEntrance=createHeaderEntrance(searchRoot,{targets:()=>[...searchRoot.querySelectorAll('.player-search-hero>.eyebrow,.player-search-hero>h1,.player-search-hero>.player-guide')],options:i=>({distance:10,duration:460,delay:i*80,easing:'cubic-bezier(0.22, 1, 0.36, 1)'})});
  const matchRoot=document.querySelector('#hero-match-page');
  const heroMatch=matchRoot?createHeroMatchController({root:matchRoot,heroModel:model,heroDetails:detailService}):null;
  let menuSwipe, pendingPlayerSearch = null;
  const menuMedia=window.matchMedia?.('(max-width: 767px)');
  let currentHash=routeHash(location,import.meta.env?.BASE_URL??'/'),lastMainHash='#/tiers';
  let scrollFrame=null;
  const previousScrollRestoration=window.history?.scrollRestoration;
  function cancelScroll(){if(scrollFrame!==null){window.cancelAnimationFrame?.(scrollFrame);scrollFrame=null;}}
  function scheduleScroll(accept,top){
    cancelScroll();if(!window.requestAnimationFrame)return;
    scrollFrame=window.requestAnimationFrame(()=>{scrollFrame=null;if(accept())window.scrollTo({top,left:0,behavior:'instant'});});
  }
  const rememberScroll=()=>{if(['list','meta','dashboard'].includes(route.page))scrollPositions.set(currentHash,window.scrollY??0);};
  const sharedFilters=document.querySelector('#statistics-filters'),filterHome=document.createComment('Shared statistics filters');sharedFilters?.before(filterHome);
  let detailState = { status: 'loading', result: null, error: '' };
  let perkGeneration=0,perkKey=null,perkState={status:'unavailable',result:null};
  function resetPerks(){++perkGeneration;perkKey=null;perkState={status:perkStatisticsService?'idle':'unavailable',result:null};}
  function loadPerks(){
    if(!perkStatisticsService||detailState.status!=='ready'||perkKey===route.key)return;
    const key=route.key,token=++perkGeneration;perkKey=key;perkState={status:'loading',result:null};
    Promise.resolve().then(()=>perkStatisticsService.getHeroPerks(key)).then(result=>{
      if(token!==perkGeneration||route.page!=='detail'||route.key!==key)return;
      perkState={status:'ready',result};
    }).catch(error=>{if(token===perkGeneration)perkState={status:'error',result:null,error:error.message};})
      .finally(()=>{if(token===perkGeneration)render();});
  }
  const heroMaps=createHeroMapRecommendationController({service:heroMapService,onChange:()=>render()});let heroMapState=null;
  function leaveHeroMaps(){heroMaps.leave();heroMapState=null;}
  function loadHeroMaps(){
    if(route.tab!=='overview'){leaveHeroMaps();return;}if(!heroMapService||detailState.status!=='ready')return;
    heroMapState=heroMaps.setContext(route.key,model.state.statsFilters);
  }
  let historyGeneration = 0, historyKey, historyDays = 7;
  let historyState = { status: 'idle', days: historyDays };
  let historyMetric = 'pickRate', historyArchive;
  let chartMode='comparison',chartContext='';
  const historyScope = 'compare';
  function resetHistory() { ++historyGeneration; historyKey = null; historyMetric = 'pickRate'; historyArchive = null; historyState = { status: 'idle', days: historyDays }; }
  function historyResult(result, key, filters, days) {
    const snapshots = [...result.snapshots, ...(result.gaps ?? []).map(entry => ({ ...entry, records: [] }))];
    const options = { days, now: Date.parse(result.observedUntil), metric: historyMetric };
    const data = buildObservationTimeline(snapshots,key,filters,{...options,currentPatch:CURRENT_STATISTICS_PATCH});
    data.warnings.push(...(result.warnings ?? [])); return { status: 'ready', days, result: data };
  }
  function loadHistory() {
    if (!historyService || detailState.status !== 'ready') return;
    const filters = { ...model.state.statsFilters, map: 'all' }, key = route.key;
    const signature = `${key}:${statisticsQuery(filters)}:${historyDays}:${historyScope}`;
    if (historyKey === signature) return;
    historyKey = signature; const token = ++historyGeneration, days = historyDays;
    historyArchive = null; historyState = { status: 'loading', days };
    const scope = historyScope;
    Promise.resolve().then(() => historyService.getHistory(filters, { days, scope,refresh:true })).then(result => {
      if (token !== historyGeneration || route.page !== 'detail' || route.key !== key) return;
      if (!result.snapshots.length && result.warnings?.length) throw new Error('저장된 이력 파일을 읽지 못했습니다. 다시 시도해 주세요.');
      historyArchive = result; historyState = historyResult(result, key, filters, days);
    }).catch(error => {
      if (token === historyGeneration) historyState = { status: 'error', days, error: error.message };
    }).finally(() => { if (token === historyGeneration) render(); });
  }
  function render() {
    updateSEO(route,model);
    // Prepare before any controller/view makes the destination visible.
    if(route.page==='dashboard')dashboardController?.prepareEntrance?.();
    if(route.page==='list'||route.page==='meta'&&!menuMedia?.matches)bannerEntrance.prepare();
    if(route.page==='player-search')searchEntrance.prepare();
    searchEntrance.setActive(route.page==='player-search');
    const mobile=menuMedia?.matches??(window.innerWidth<=767);
    menuView.render(route,lastMainHash,mobile);
    heroMatch?.setRoute(route.code);heroMatch?.setActive(route.page==='find-hero');
    playerSearch.setActive(route.page==='player-search'||route.page==='player');
    if(route.page==='player-search'||route.page==='player')playerSearch.setRoute(route.page==='player'?route.id:null);
    document.querySelector('#list-page').hidden = route.page !== 'list'&&!(route.page==='meta'&&!mobile);
    const dashboardRoot=document.querySelector('#dashboard-page');if(dashboardRoot)dashboardRoot.hidden=route.page!=='dashboard';
    bannerEntrance.setVisible(!document.querySelector('#list-page').hidden);
    document.querySelector('#hero-detail-page').hidden = route.page !== 'detail';
    document.querySelector('#route-not-found').hidden = route.page !== 'not-found';
    if (route.page === 'detail') {
      const nextChartContext=route.key+':'+statisticsQuery(model.state.statsFilters);if(chartContext!==nextChartContext){chartContext=nextChartContext;chartMode='comparison';}
      if(detailState.status==='ready')mapStatisticsController?.setContext(route.key,model.state.statsFilters);
      loadHistory(); loadPerks();loadHeroMaps();
      const perkPresentation=detailState.status==='ready'?{...perkState,cards:perkCardsForDetail(route.key,detailState.result.detail,perkState)}:perkState;
      detailView.render(detailState, model, route, counterService.getHeroCounters(route.key, model.state.heroes), { ...historyState, metric: historyMetric, scope: historyScope,chartMode }, mapStatisticsController?.getState(),synergyService.getHeroSynergies(route.key,model.state.heroes),perkPresentation,patchModel?.state.data,heroMapState,patchModel?.state.status);
      const host=document.querySelector('#detail-filter-host');if(host&&sharedFilters&&sharedFilters.parentElement!==host)host.append(sharedFilters);
    } else {leaveHeroMaps();mapStatisticsController?.leave();const metaHost=route.page==='dashboard'?document.querySelector('#dashboard-filter-host'):route.page==='meta'&&mobile?document.querySelector('#meta-filter-host'):null;if(metaHost&&sharedFilters){if(sharedFilters.parentElement!==metaHost)metaHost.append(sharedFilters);}else if(sharedFilters&&sharedFilters.previousSibling!==filterHome)filterHome.after(sharedFilters);}
    syncCompactMain(sharedFilters);
    dashboardController?.setActive(route.page==='dashboard');
  }
  async function load() {
    resetHistory();
    resetPerks();
    mapStatisticsController?.leave();
    const key = route.key; const token = ++generation;
    detailState = { status: 'loading', result: null, error: '' }; render();
    try {
      const result = await detailService.getHero(key);
      if (token !== generation || route.page !== 'detail' || route.key !== key) return;
      detailState = { status: 'ready', result, error: '' };
    } catch (error) {
      if (token !== generation) return;
      detailState = { status: 'error', result: null, error: error.message };
    }
    render(); detailView.focusHeading();
  }
  function commitNavigation() {
    const next=parseRoute(routeHash(location,import.meta.env?.BASE_URL??'/'));
    if(next.page==='detail'&&route.page!=='detail')lastMainHash=['list','meta','dashboard'].includes(route.page)?currentHash||'#/dashboard':'#/tiers';
    currentHash=routeHash(location,import.meta.env?.BASE_URL??'/');route=next.page==='detail'?{...next,returnHash:lastMainHash}:next;
    if (route.page !== 'detail') { ++generation; currentKey = null; resetHistory(); resetPerks(); render();
      // render activates the destination controller before consuming this one-shot intent.
      if(route.page==='player-search'&&pendingPlayerSearch!==null){
        const value=pendingPlayerSearch;pendingPlayerSearch=null;playerSearch.reset();
        document.querySelector('#player-query').value=value;playerSearch.search(value);
      }
      const targetHash=currentHash;const y=document.documentElement.classList.contains('how-swipe-transition')?0:scrollPositions.get(targetHash);if(y!==undefined||targetHash.startsWith('#/'))scheduleScroll(()=>currentHash===targetHash&&route.page!=='detail',y??0);else cancelScroll();return; }
    if (route.key !== currentKey) { currentKey = route.key;const key=currentKey;load();scheduleScroll(()=>route.page==='detail'&&route.key===key,0); }
    else render();
  }
  const pageTransition=createPageTransition();let navigated=false;
  const pageRoot=page=>document.querySelector({'find-hero':'#hero-match-page','dashboard':'#dashboard-page','list':'#list-page','detail':'#hero-detail-page','player-search':'#player-search-page','player':'#player-search-page','meta':'#meta-page'}[page]??'#route-not-found');
  function navigate(){
    const hash=routeHash(location,import.meta.env?.BASE_URL??'/'),next=parseRoute(hash);
    if(next.page!=='player-search')pendingPlayerSearch=null;
    if(navigated&&!document.documentElement.classList.contains('how-swipe-transition')&&route.page!==next.page){
      pageTransition.run(pageRoot(route.page),pageRoot(next.page),commitNavigation,()=>routeHash(location,import.meta.env?.BASE_URL??'/')===hash);
    }else{pageTransition.cancel();commitNavigation();}
    navigated=true;
  }
  const retry = event => {
    if (route.page !== 'detail') return;
    if(event.target.closest('[data-hero-maps-retry]')){heroMaps.retry();heroMapState=heroMaps.getState();render();}
    const recommended=event.target.closest('[data-hero-map]');if(recommended){const select=document.querySelector('#stats-map');if(select){select.value=recommended.dataset.heroMap;select.dispatchEvent(new Event('change',{bubbles:true}));}}

    if (event.target.closest('[data-action="detail-retry"]')) load();
    if (event.target.closest('[data-action="map-stats-retry"],[data-map-stats-retry]')) mapStatisticsController?.retry();
    const mode=event.target.closest('[data-chart-mode]');if(mode&&['comparison','history'].includes(mode.dataset.chartMode)){chartMode=mode.dataset.chartMode;render();}
    const metric = event.target.closest('[data-history-metric]');
    if (metric && HISTORY_METRICS.includes(metric.dataset.historyMetric)) {
      historyMetric = metric.dataset.historyMetric;
      if (historyArchive) historyState = historyResult(historyArchive, route.key, { ...model.state.statsFilters, map: 'all' }, historyDays);
      render();
    }
    if (event.target.closest('[data-action="history-retry"]')) { historyKey = null; render(); }
    if (event.target.closest('[data-action="perk-stats-retry"]')) { perkKey=null; render(); }
  };
  const mapChange=()=>{};
  const dashboardSearch=event=>{const value=event.detail?.query;try{playerQuery(value);}catch{return;}if(typeof value!=='string'||!value.trim())return;
    pendingPlayerSearch=value;
    window.history.pushState(null,'',localizedURL('#/player-search',getLanguage(),import.meta.env?.BASE_URL??'/'));navigate();
  };
  const resetPlayerMenu=event=>{if(event.button>0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    if(event.target.closest('.main-menu a[data-main-menu="player-search"],.site-header a[href="#/player-search"]'))playerSearch.reset();
  };
  return {
    start() { menuSwipe?.destroy();menuSwipe=createMenuSwipe({getPage:()=>route.page});document.addEventListener('how:playersearch',dashboardSearch);if(previousScrollRestoration!==undefined)window.history.scrollRestoration='manual';menuMedia?.addEventListener?.('change',render);window.addEventListener('hashchange', navigate);window.addEventListener('scroll',rememberScroll,{passive:true});document.addEventListener('click',rememberScroll,true); document.addEventListener('click', retry);document.addEventListener('click',resetPlayerMenu); document.addEventListener('change',mapChange); navigate(); },
    refresh: render,
    refreshLanguage(){if(route.page==='detail')load();else render();heroMatch?.refreshLanguage();},
    stop() { heroMatch?.destroy();pendingPlayerSearch=null;leaveHeroMaps();heroMaps.destroy();pageTransition.destroy();menuSwipe?.destroy();document.removeEventListener('how:playersearch',dashboardSearch);dashboardController?.stop();bannerEntrance.destroy();searchEntrance.destroy();playerSearch.stop();++generation;cancelScroll();menuMedia?.removeEventListener?.('change',render);if(previousScrollRestoration!==undefined)window.history.scrollRestoration=previousScrollRestoration; resetHistory();resetPerks();mapStatisticsController?.leave(); window.removeEventListener('hashchange', navigate);window.removeEventListener('scroll',rememberScroll);document.removeEventListener('click',rememberScroll,true); document.removeEventListener('click', retry);document.removeEventListener('click',resetPlayerMenu);document.removeEventListener('change',mapChange); },
  };
}
