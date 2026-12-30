import {getLanguage} from '../i18n/i18n.js';
import {storedSelectionRankChanges,rankSelectionDiagnostic} from './rankArchiveModel.js';
import {dailyRankChanges} from './dailyRankModel.js';
import {label} from '../i18n/i18n.js';
import {ROLE_NAMES as ROLES} from '../i18n/roles.js';
import { attachMetaTiers } from '../domain/meta.js';
import {recommendationOrder} from '../domain/recommendationPolicy.js';
import {applyMetaRecommendation} from '../domain/metaV22Policy.js';
import {DEFAULT_META_POLICY} from '../domain/metaPolicies.js';
import { DEFAULT_FILTERS, statisticsQuery,isCompositeDivision,divisionMembers } from './statisticsModel.js';
import {hotTrend} from '../domain/hotTrend.js';
import {hiddenGems} from '../domain/insights.js';
export {ROLES};
// Shared ordering for the full roster and dashboard, without changing filter state.
export function compareHowTier(a,b) {
  const group=recommendationOrder(a)-recommendationOrder(b);if(group)return group;
  if(a.metaScore==null&&b.metaScore!=null)return 1;
  if(b.metaScore==null&&a.metaScore!=null)return -1;
  if(a.metaScore!==b.metaScore)return b.metaScore-a.metaScore;
  return a.name.localeCompare(b.name,'ko')||a.key.localeCompare(b.key,'en');
}

// Ordinals describe this sorted cohort, never the API or a separate strength score.
export function buildListSelection(sorted, state) {
  const query=state.query.trim().normalize('NFKC').toLocaleLowerCase('ko');
  const alphabetical=state.sort.startsWith('name-');
  const label=alphabetical?'현재 이름 정렬의 표시 순서':'현재 조회 조건 및 정렬 기준의 HOW 순번';
  const ordinals=new Map(sorted.map((hero,index)=>[hero.key,alphabetical||hero.tier&&hero.metaScore!=null?index+1:null]));
  return {heroes:sorted.filter(hero=>(!state.favoritesOnly||state.favorites.has(hero.key))&&`${hero.name} ${hero.key}`.normalize('NFKC').toLocaleLowerCase('ko').includes(query)),ordinals,label};
}

export function safeImage(value) {
  try { const url = new URL(value); return url.protocol === 'https:' ? url.href : ''; } catch { return ''; }
}

export function normalizeHeroes(data) {
  if (!Array.isArray(data)) throw new Error('영웅 목록의 응답 형식이 올바르지 않습니다.');
  const seen = new Set();
  return data.map(item => {
    if (!item || typeof item.key !== 'string' || !/^[a-z0-9-]+$/.test(item.key) || typeof item.name !== 'string' || !item.name.trim() || !Object.hasOwn(ROLES, item.role) || seen.has(item.key)) {
      throw new Error('영웅 데이터 검증에 실패했습니다. 잠시 후 다시 시도해 주세요.');
    }
    seen.add(item.key);
    return Object.freeze({ key: item.key, name: item.name.trim(), role: item.role, portrait: safeImage(item.portrait), description: typeof item.description === 'string' ? item.description : '', statistics: null });
  });
}

export function createHeroModel(favorites = [],{metaPolicy=DEFAULT_META_POLICY}={}) {
  const state = { heroes: [], favorites: new Set(favorites), query: '', role: 'all', sort: 'tier-desc', favoritesOnly: false, quickView: 'all', status: 'loading', error: '', fetchedAt: null, statistics: null, statsStatus: 'idle', statsError: '', statsFilters: { ...DEFAULT_FILTERS }, previousSnapshot: null, snapshotStatus: 'idle', snapshotError: '' };
  state.metaPolicy=metaPolicy;
  const enriched = (statistics=state.statistics, filters=state.statsFilters) => {
    // Production Service always supplies cohort metadata. Never score a different cohort.
    const matches = statistics?.filters && statisticsQuery(statistics.filters) === statisticsQuery(filters);
    const records=matches?[...(statistics?.records??[])]:[];
    if(matches&&isCompositeDivision(filters.division))for(const hero of state.heroes)if(!records.some(r=>r.hero===hero.key))records.push({hero:hero.key,winRate:null,pickRate:null,banRate:null,missingDivisions:divisionMembers(filters.division)});
    const roster=[...state.heroes,...(state.officialHeroes??[]).filter(h=>!state.heroes.some(v=>v.key===h.key)).map(h=>({key:h.key,name:h.names[getLanguage()]??h.names.en,role:h.role,portrait:h.portrait,description:'',statistics:null,officialSource:true}))];
    return attachMetaTiers(roster,records,metaPolicy).map(hero=>applyMetaRecommendation(hero,metaPolicy));
  };
  return {
    state,
    enrichedHeroes: enriched,
    heroByKey(key) { return enriched().find(hero => hero.key === key); },
    heroForStatistics(key,statistics,filters) { return enriched(statistics??null,filters).find(hero=>hero.key===key); },
    visibleHeroes() { return this.listSelection().heroes; },
    listSelection() {
      const selection=buildListSelection(this.sortedHeroes(),state);
      const quick=state.favoritesOnly?'favorites':state.quickView;
      if(quick==='favorites')selection.heroes=selection.heroes.filter(hero=>state.favorites.has(hero.key));
      else if(quick==='hot'||quick==='gems'){
        const all=enriched(),current=state.statsStatus==='ready'&&!state.statistics?.stale?state.statistics:null;
        const chosen=quick==='hot'?hotTrend(all,current,state.previousSnapshot).heroes:current?hiddenGems(all):[];
        const keys=new Set(chosen.map(hero=>hero.key));selection.heroes=selection.heroes.filter(hero=>keys.has(hero.key));
      }
      const eligible=metaPolicy.version===DEFAULT_META_POLICY.version&&state.sort==='tier-desc';
      selection.rankDiagnostic=state.sort!=='tier-desc'?'sort-ineligible':metaPolicy.version!==DEFAULT_META_POLICY.version?'policy-mismatch':state.statsStatus==='loading'?'statistics-loading':['stale','error'].includes(state.statsStatus)?'statistics-unavailable':state.dailyRankStatus&&state.dailyRankStatus!=='ready'?state.dailyRankStatus:rankSelectionDiagnostic({archive:state.dailyRankArchive,heroes:state.heroes,filters:state.statsFilters,role:state.role,sorted:this.sortedHeroes()});
      const changes=eligible&&state.dailyRankArchive?storedSelectionRankChanges({archive:state.dailyRankArchive,heroes:state.heroes,filters:state.statsFilters,role:state.role,sorted:this.sortedHeroes()}):eligible&&state.role!=='all'?dailyRankChanges({snapshots:state.dailyRankSnapshots??[],heroes:state.heroes,filters:state.statsFilters,role:state.role}):new Map();
      // Daily deltas compare the two stored observations, never today's live ordinal.
      // Legacy snapshot markers retain their original ordinal guard.
      selection.changes=[...changes].every(([key,value])=>value.basis==='daily-observation'||selection.ordinals.get(key)===value.currentRank)?changes:new Map();
      if(['stale','error','loading'].includes(state.statsStatus))selection.changes=new Map();
      return selection;
    },
    sortedHeroes() {
      return enriched().filter(hero => state.role === 'all' || hero.role === state.role)
        .sort((a, b) => {
          if (state.sort === 'tier-desc') {
            return compareHowTier(a,b);
          }
          if (state.sort === 'meta-desc' || state.sort === 'tier-desc') {
            if (a.metaScore == null && b.metaScore != null) return 1;
            if (b.metaScore == null && a.metaScore != null) return -1;
            if (a.metaScore !== b.metaScore) return b.metaScore - a.metaScore;
          }
          const field = state.sort === 'winrate-desc' ? 'winRate' : state.sort === 'pickrate-desc' ? 'pickRate' : state.sort === 'banrate-desc' ? 'banRate' : null;
          if (field) {
            const av = a.statistics?.[field], bv = b.statistics?.[field];
            if (av != null || bv != null) {
              if (av == null) return 1;
              if (bv == null) return -1;
              if (av !== bv) return bv - av;
            }
          }
          return a.name.localeCompare(b.name, 'ko') * (state.sort === 'name-desc' ? -1 : 1) || a.key.localeCompare(b.key, 'en');
        });
    },
  };
}
