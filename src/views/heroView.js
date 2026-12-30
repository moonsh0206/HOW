import {rankDiagnosticText} from './rankDiagnosticView.js';
import {rankPosition} from './rankChangeView.js';
import {errorText} from '../i18n/i18n.js';
import {roleIcon,roleBadge,roleName} from './roleIcon.js';
import {roleTranslationKey} from '../i18n/roles.js';
import {metaTierEmblem} from './metaTierEmblem.js';
import {formatLocale} from '../i18n/i18n.js';
import {t,label as translateLabel} from '../i18n/i18n.js';
import {syncCompactMain} from './compactMainView.js';
import { MODES, REGIONS, DIVISION_GROUPS, filterLabel,divisionName,isCompositeDivision,COMPOSITE_NOTICE } from '../models/statisticsModel.js';
import { METRICS, metricValue, metricClass } from './statisticsUI.js';
import { tierButton, showTierReason, closeTierHelp } from './tierReasonView.js';
import { MAP_KEYS,MAP_NAMES } from '../models/mapModel.js';
import {statisticsNeedsReview,qualitySummary} from '../models/statisticsQuality.js';
import {createFilterCombobox} from './filterCombobox.js';
import {RANK_OPTIONS,mapDropdownOptions} from './filterOptions.js';
import {rankEmblem} from './rankEmblem.js';
import {heroMetaTrends} from '../models/heroMetaTrendModel.js';
import {heroMetaTrendCell} from './heroMetaTrendView.js';
import {renderHotWorkspace} from './hotWorkspaceView.js';
import {hotTrend} from '../domain/hotTrend.js';

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function portrait(hero) {
  const frame = element('span', '', 'portrait');
  frame.textContent = hero.name.slice(0, 1);
  if (hero.portrait) {
    const image = element('img'); image.src = hero.portrait; image.alt = ''; image.loading = 'lazy';
    image.addEventListener('error', () => image.remove(), { once: true }); frame.append(image);
  }
  return frame;
}
function favoriteButton(hero, favorites) {
  const selected = favorites.has(hero.key);
  const button = element('button', selected ? '★' : '☆', 'favorite-button');
  button.dataset.favorite = hero.key;
  button.setAttribute('aria-pressed', selected);
  button.setAttribute('aria-label', t("message.c0cb69cdc224",{"0":(hero.name)}));
  return button;
}
function heroIdentity(hero, { card = false } = {}) {
  const button = element('button', undefined, 'hero-identity');
  button.dataset.hero = hero.key;
  const text = element('span', undefined, 'hero-name');
  text.append(element('strong', hero.name), element('small', hero.key.toUpperCase()));
  if (hero.metaScore != null) text.append(element('small', `META ${hero.metaScore.toFixed(1)}`, 'meta-hint'));
  if(hero.statistics?.missingDivisions?.length)text.append(element('small',t("message.8cf3f5d2acc2",{"0":(hero.statistics.missingDivisions.map(divisionName).join(', '))}),'meta-hint'));
  if(statisticsNeedsReview(hero.statistics))text.append(element('small',t("message.12be922782a8",{"0":(hero.statistics.reviewDivisions?.length?` · ${hero.statistics.reviewDivisions.map(divisionName).join(', ')}`:'')}),'quality-note'));
  if (card) text.append(roleBadge(hero.role,{showLabel:true}));
  button.append(portrait(hero), text);
  button.setAttribute('aria-label', t("message.5ee0a003d28c",{"0":(hero.name)}));
  return button;
}

// Both layouts consume the same filtered Model selection and event attributes.
function ordinalNode(tag, ordinal, label, change) {
  label=translateLabel(label);
  const number=element(tag,undefined,'hero-ordinal');const position=rankPosition(ordinal,change);number.append(position);
  number.dataset.ordinal=ordinal==null?'':String(ordinal);
  number.title=ordinal==null?t("미분류 · HOW 순번 미제공"):label;
  number.setAttribute('aria-label',ordinal==null?t("미분류 · 순번 미제공"):`${label} ${ordinal}`);
  if(ordinal===1)number.classList.add('hero-ordinal-first');
  if(change){
    const marker=position.querySelector('.rank-change');
    number.setAttribute('aria-label',`${number.getAttribute('aria-label')}. ${marker.getAttribute('aria-label')}`);

  }
  return number;
}
export function createHeroCard(hero, favorites, ordinal=null, ordinalLabel=t("현재 조회 조건 및 정렬 기준의 HOW 순번"),change) {
  const card = element('li', undefined, 'hero-card');
  const header = element('div', undefined, 'hero-card-header');
  header.append(ordinalNode('span',ordinal,ordinalLabel,change),heroIdentity(hero, { card: true }), favoriteButton(hero, favorites));
  const stats = element('dl', undefined, 'hero-card-stats');
  for (const [field, label] of METRICS) {
    const metric = element('div');
    metric.append(element('dt', label), metricCell(hero, field));
    stats.append(metric);
  }
  card.append(header, stats);
  return card;
}
export function createHeroView() {
  const rows = document.querySelector('#hero-rows');
  const cards = document.querySelector('#hero-cards');
  const dialog = document.querySelector('#hero-dialog');
  function syncRoleFilters(roster=[]){for(const button of document.querySelectorAll('.role-filters [data-role]')){
    const role=button.dataset.role;if(role==='all')button.textContent=t('전체');
    else{button.dataset.i18n=roleTranslationKey(role);let caption=button.querySelector('.role-filter-label');if(!caption){caption=element('span',undefined,'role-filter-label');button.replaceChildren(roleIcon(role),caption);}caption.textContent=roleName(role);button.title=roleName(role);button.setAttribute('aria-label',roleName(role));}
    if(roster.length&&button.closest('.hero-workspace-rail')){const count=role==='all'?roster.length:roster.filter(hero=>hero.role===role).length;let badge=button.querySelector('.rail-role-count');if(!badge){badge=element('span',undefined,'rail-role-count');button.append(badge);}badge.textContent=String(count);button.setAttribute('aria-label',`${role==='all'?t('전체'):roleName(role)} ${count}`);}
  }}
  syncRoleFilters();
  for(const legend of document.querySelectorAll('.tier-legend'))legend.replaceChildren(...['S','A','B','C','D'].map(tier=>metaTierEmblem(tier,{decorative:false})));
  let detailKey,lastReadySelection=null,lastTrendArchive,lastTrendHeroes,lastTrendFilters,lastTrendDay,cachedTrends=new Map();
  dialog.addEventListener('close', () => document.documentElement.classList.remove('detail-open'));
  const basicCombos=[];
  for (const [id, choices] of [['#stats-mode', MODES], ['#stats-region', REGIONS]]) {
    const select = document.querySelector(id);
    for (const [value, label] of Object.entries(choices)) { const option = element('option', label); option.value = value; select.append(option); }
    basicCombos.push(createFilterCombobox(select,{options:Object.entries(choices).map(([value,label])=>({value,label}))}));
  }
  const divisions = document.querySelector('#stats-division');
  const mapSelect=document.querySelector('#stats-map');
  for(const [key,name] of [['all',t("전체 전장")],...[...MAP_KEYS].map(key=>[key,MAP_NAMES[key]])]){const option=element('option',name);option.value=key;mapSelect.append(option);}
  for (const group of DIVISION_GROUPS) {
    const optgroup = element('optgroup'); optgroup.label = group.label;
    for (const key of group.keys) { const option = element('option', divisionName(key)); option.value = key; optgroup.append(option); }
    divisions.append(optgroup);
  }
  const divisionCombo=createFilterCombobox(divisions,{options:RANK_OPTIONS,icon:rankEmblem});
  const mapCombo=createFilterCombobox(mapSelect,{options:mapDropdownOptions([...MAP_KEYS].map(key=>({key})))});
  const sortSelect=document.querySelector('#sort');
  const sortCombo=createFilterCombobox(sortSelect,{options:[...sortSelect.options].map(option=>({value:option.value,label:option.textContent}))});
  function renderDetailStatistics(hero, state) {
    let summary = document.querySelector('#detail-statistics');
    if (!summary) { summary = element('section'); summary.id = 'detail-statistics'; document.querySelector('#detail-content').append(summary); }
    summary.replaceChildren(element('h3', t("실제 통계 · HOW 자체 티어")));
    const metrics = element('dl', undefined, 'hero-card-stats detail-metrics');
    for (const [field, label] of METRICS) { const group = element('div'),value=element('dd');if(field==='tier')value.append(tierButton(hero));else{value.textContent=metricValue(hero,field);value.className=metricClass(hero,field);} group.append(element('dt', label),value); metrics.append(group); }
    summary.append(metrics);
    if (state) summary.append(element('p', filterLabel(state.statsFilters)), element('p', state.statistics ? t("message.503de67ec071",{"0":(state.statistics.stale || state.statsStatus === 'error' ? t("오래된 통계 · ") : ''),"1":(new Date(state.statistics.fetchedAt).toLocaleString(formatLocale(),{timeZone:'Asia/Seoul'}))}) : t("이 조건의 통계가 없습니다.")));
  }
  return {
    setMaps(maps,selected='all') {
      mapSelect.replaceChildren();const all=element('option',t("전체 전장"));all.value='all';mapSelect.append(all);
      for(const map of maps){const option=element('option',MAP_NAMES[map.key]);option.value=map.key;mapSelect.append(option);}
      if(selected!=='all'&&!maps.some(map=>map.key===selected)){const option=element('option',t("message.ad28257d7b47",{"0":(MAP_NAMES[selected])}));option.value=selected;mapSelect.append(option);}
      mapSelect.value=selected;
      mapCombo.setOptions(mapDropdownOptions(maps,selected));
    },
    render(model) {
      const { state } = model;
      const selection=model.listSelection();
      let rankNote=document.querySelector('#rank-comparison-note');
      if(!rankNote){rankNote=element('p',undefined,'rank-comparison-note');rankNote.id='rank-comparison-note';rankNote.setAttribute('role','status');document.querySelector('#heroes .list-meta').after(rankNote);}
      rankNote.hidden=state.sort!=='tier-desc'||state.quickView==='hot';
      rankNote.textContent=rankDiagnosticText(selection.rankDiagnostic);
      for(const container of [rows,cards]){container.dataset.rankStatus=selection.rankDiagnostic??'unknown';container.dataset.rankError=state.dailyRankError??'';}
      const heroes = selection.heroes;
      const trendFilters=JSON.stringify(state.statsFilters),trendDay=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
      if(lastTrendArchive!==state.dailyRankArchive||lastTrendHeroes!==state.heroes||lastTrendFilters!==trendFilters||lastTrendDay!==trendDay){cachedTrends=heroMetaTrends(model);lastTrendArchive=state.dailyRankArchive;lastTrendHeroes=state.heroes;lastTrendFilters=trendFilters;lastTrendDay=trendDay;}
      const trends=cachedTrends;
      const quick=state.favoritesOnly?'favorites':state.quickView;
      for(const button of document.querySelectorAll('.hero-quick-views [data-quick-view]')){
        const label=button.dataset.quickView==='favorites'?t('즐겨찾기'):button.dataset.quickView==='hot'?t('HOT 영웅'):t('숨은 꿀영웅');
        button.querySelector('span').textContent=label;button.setAttribute('aria-pressed',String(quick===button.dataset.quickView));
      }
      document.querySelector('.hero-quick-views .rail-heading').textContent=t('빠른 보기');
      document.querySelector('.hero-workspace-rail>.rail-heading').textContent=t('역할');
      document.querySelector('[data-trend-heading]').textContent=t('메타스코어 추이 · 7일');
      const selectionMode=`${state.role}:${quick}`;
      const animateSelectionChange=state.status==='ready'&&lastReadySelection!==null&&selectionMode!==lastReadySelection;
      if(state.status==='ready')lastReadySelection=selectionMode;
      document.querySelector('#ordinal-heading').title=selection.label;
      document.querySelector('#ordinal-heading').setAttribute('aria-label',t("message.e0a12a7fe593",{"0":(selection.label)}));
      document.querySelector('#sort').value = state.sort;
      sortCombo.sync();
      document.querySelector('#list-title').firstChild.textContent = ({favorites:t('내 즐겨찾기'),hot:t('HOT 영웅'),gems:t('숨은 꿀영웅')})[quick]??t('영웅 메타 티어');
      document.querySelector('#stats-mode').value = state.statsFilters.gamemode;
      document.querySelector('#stats-region').value = state.statsFilters.region;
      document.querySelector('#stats-division').value = state.statsFilters.division;
      document.querySelector('#stats-map').value = state.statsFilters.map;
      document.querySelector('#stats-division').disabled = state.statsFilters.gamemode !== 'competitive';
      const statsMessage = document.querySelector('#stats-status');
      const hasStats = state.statistics?.records.length > 0;
      const stale = state.statistics?.stale || state.statsStatus === 'error' && hasStats;
      document.querySelector('#active-cohort').textContent = `${filterLabel(state.statsFilters)}${state.statsFilters.map!=='all'?t(" · 선택 전장 기준"):''}${(state.metaPolicy?.version==='local-60-27-13'||state.metaPolicy?.preview===true)?t(" · 로컬 실험 모델"):''}`;
      document.querySelector('#active-cohort-freshness').textContent = t("message.b4ee07800ee7",{"0":(state.statsStatus === 'loading' ? t("현재 조건 조회 중") : state.statistics ? t("message.89bac84cd658",{"0":(new Date(state.statistics.fetchedAt).toLocaleString(formatLocale(),{timeZone:'Asia/Seoul'})),"1":(stale ? t(" · 오래된 통계") : '')}) : t("현재 조건의 성공한 통계 조회 없음"))});
      document.querySelector('#stats-division').title = state.statsFilters.gamemode === 'quickplay' ? t("빠른 대전은 전체 등급으로 조회합니다.") : t("개별 등급 또는 HOW 등급 균등 평균을 선택합니다. 그랜드마스터는 챔피언을 포함합니다.");
      basicCombos.forEach(combo=>combo.sync());divisionCombo.sync();mapCombo.sync();
      statsMessage.dataset.state = stale ? 'stale' : state.statsStatus;
      statsMessage.setAttribute('aria-description',isCompositeDivision(state.statsFilters.division)?translateLabel(COMPOSITE_NOTICE):'');
      statsMessage.textContent = state.statsStatus === 'loading' ? t("message.4a786f66695b",{"0":(hasStats ? t(" · 이전 조회값을 표시합니다") : t(" · 도착 전까지 미제공"))}) : stale ? t("message.33c91444afb7",{"0":(errorText(state.statsError))}) : state.statsStatus === 'error' ? t("message.1af811dcd443",{"0":(errorText(state.statsError))}) : state.statsStatus === 'empty' ? t("이 조회 조건의 통계가 없습니다.") : state.statsStatus === 'ready' ? t('ui.statsReady') : t("통계 연결 대기 중");
      if(isCompositeDivision(state.statsFilters.division))statsMessage.textContent+=` · ${t('ui.composite')}${errorText(state.statistics?.error)?` · ${errorText(state.statistics.error)}`:''}`;
      syncCompactMain();
      const quality=qualitySummary(state.statistics?.records??[]);if(quality.review)statsMessage.textContent+=t("message.8a2e056398e8",{"0":(quality.review)});
      document.querySelector('#stats-cohort').textContent = t("message.52241c8dde4b",{"0":(filterLabel(state.statsFilters))});
      document.querySelector('#stats-timestamp').textContent = state.statistics ? t('ui.sourceTime',{time:new Date(state.statistics.fetchedAt).toLocaleString(formatLocale(),{timeZone:'Asia/Seoul'})})+(stale?t(' (오래됨)'):'') : t("HOW 통계 조회: 아직 성공한 조회 없음");
      if (dialog.open && detailKey) { const current = model.heroByKey(detailKey); if (current) renderDetailStatistics(current, state); }
      document.querySelector('#result-count').textContent = state.status === 'ready' ? String(heroes.length).padStart(2, '0') : '—';
      document.querySelector('#favorite-count').textContent = state.favorites.size;
      for (const [id, current] of [['#nav-heroes', !state.favoritesOnly], ['#nav-favorites', state.favoritesOnly]]) {
        const link = document.querySelector(id);
        if(link.dataset.mainMenu)continue;
        if (current) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
      }
      syncRoleFilters(model.enrichedHeroes());document.querySelectorAll('[data-role]').forEach(button => button.setAttribute('aria-pressed', button.dataset.role === state.role));
      document.querySelector('#heroes').setAttribute('aria-busy', state.status === 'loading');
      const message = document.querySelector('#data-state');
      message.replaceChildren();
      if (state.status === 'loading') message.append(element('span', '', 'spinner'), element('h3', t("영웅들을 불러오는 중")), element('p', t("OverFast API에서 영웅 정보를 가져오고 있습니다.")));
      else if (state.status === 'error') {
        message.append(element('h3', t("잠시 연결이 끊겼어요")), element('p', errorText(state.error)));
        const retry = element('button', t("다시 시도"), 'primary-button'); retry.dataset.action = 'retry'; message.append(retry);
      } else if (!heroes.length) message.append(element('h3', quick==='favorites' && !state.favorites.size ? t("첫 번째 영웅을 저장해 보세요") : quick==='hot'?t('hotv3.empty'):quick==='gems'?t('현재 조건에서 선정 기준을 충족한 영웅이 없습니다.'):t("일치하는 영웅이 없습니다")), element('p', t("검색어나 역할 필터를 바꾸거나 영웅 옆의 별을 눌러 보세요.")));
      message.hidden = state.status === 'ready' && heroes.length > 0;
      const showHot=quick==='hot'&&message.hidden,hotHost=document.querySelector('#hot-workspace');
      document.querySelector('#table-wrap').hidden = !message.hidden||showHot;
      hotHost.hidden=!showHot;
      if(showHot){const current=state.statsStatus==='ready'&&!state.statistics?.stale?state.statistics:null;renderHotWorkspace(hotHost,hotTrend(model.enrichedHeroes(),current,state.previousSnapshot),state.previousSnapshot,new Set(heroes.map(hero=>hero.key)));if(animateSelectionChange)for(const [index,card] of [...hotHost.querySelectorAll('.hot-workspace-card')].entries()){card.classList.add('hero-role-enter');card.style.setProperty('--hero-enter-delay',`${index*30}ms`);}}
      else hotHost.replaceChildren();
      document.querySelector('#result-summary').textContent = state.status === 'ready' ? t("message.635044c51455",{"0":(heroes.length),"1":(heroes.filter(hero => hero.tier).length)}) : state.status === 'loading' ? t("영웅 정보 연결 중") : t("영웅 정보를 가져오지 못했습니다");
      document.querySelector('#updated-at').textContent = state.fetchedAt ? t("message.9708cc352b1d",{"0":(new Date(state.fetchedAt).toLocaleString(formatLocale(),{timeZone:'Asia/Seoul'}))}) : t("영웅 정보 조회 —");
      const fragment = document.createDocumentFragment();
      const cardFragment = document.createDocumentFragment();
      for (const [index,hero] of heroes.entries()) {
        const row = element('tr');
        const identity = element('td');
        identity.append(heroIdentity(hero));
        const role = element('td'); role.className='role-cell';role.append(roleBadge(hero.role,{showLabel:true}));
        row.append(ordinalNode('td',selection.ordinals.get(hero.key),selection.label,selection.changes?.get(hero.key)),identity, role);
        for (const [field, label] of METRICS) { const cell = element('td');if(field==='tier')cell.className='tier-cell'; const value = metricValue(hero, field); cell.append(field === 'tier' ? tierButton(hero) : element('span', value, metricClass(hero, field))); cell.setAttribute('aria-label', `${label} ${value}`); row.append(cell); }
        if(animateSelectionChange&&index<11){row.classList.add('hero-role-enter');row.style.setProperty('--hero-enter-delay',`${index*30}ms`);}
        row.append(heroMetaTrendCell(trends.get(hero.key),hero.name));
        const favoriteCell = element('td');
        favoriteCell.append(favoriteButton(hero, state.favorites)); row.append(favoriteCell); fragment.append(row);
        const card=createHeroCard(hero, state.favorites,selection.ordinals.get(hero.key),selection.label,selection.changes?.get(hero.key));
        card.append(heroMetaTrendCell(trends.get(hero.key),hero.name,'div'));
        if(animateSelectionChange&&index<11){card.classList.add('hero-role-enter');card.style.setProperty('--hero-enter-delay',`${index*30}ms`);}
        cardFragment.append(card);
      }
      const focused = document.activeElement;
      const active = rows.contains(focused) || cards.contains(focused) ? focused?.dataset.favorite : undefined;
      const focusRegion = focused?.closest('#hero-cards') ? cards : rows;
      const focusIndex = [...focusRegion.querySelectorAll('[data-favorite]')].indexOf(focused);
      rows.replaceChildren(fragment);
      cards.replaceChildren(cardFragment);
      if (active) {
        const remaining = [...focusRegion.querySelectorAll('[data-favorite]')];
        const target = remaining.find(button => button.dataset.favorite === active) ?? remaining[Math.min(focusIndex, remaining.length - 1)] ?? document.querySelector('#hero-search');
        target.focus({ preventScroll: true });
      }
    },
    showTierReason,
    closeTierReason: closeTierHelp,
    showDetail(hero, state) {
      detailKey = hero.key;
      const content = document.querySelector('#detail-content'); content.replaceChildren(portrait(hero));
      const title = element('h2', hero.name); title.id = 'detail-name';
      content.append(title,roleBadge(hero.role,{showLabel:true}), element('p', hero.description || t("현재 제공된 소개 정보가 없습니다.")));
      renderDetailStatistics(hero, state);
      dialog.showModal();
      document.documentElement.classList.add('detail-open');
    },
    closeDetail() { dialog.close(); },
    notify(message) { const notice = document.querySelector('#storage-notice'); notice.textContent = translateLabel(message); notice.hidden = false; },
  };
}

function metricCell(hero, field) { const cell = element('dd'); cell.append(field === 'tier' ? tierButton(hero) : element('span', metricValue(hero, field), metricClass(hero, field))); return cell; }
