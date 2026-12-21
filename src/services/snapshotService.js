import {buildPatchObservationGroups} from '../models/patchObservationV3Model.js';
import {expandDailyLight} from '../models/dailyLightModel.js';
import { statisticsQuery,isCompositeDivision,divisionMembers } from '../models/statisticsModel.js';
import {combineDivisionHistory} from '../models/compositeHistoryModel.js';
import { normalizeSnapshot, isObservationTime } from '../models/snapshotModel.js';
import {expandSnapshotFile} from '../models/snapshotV2Model.js';
import { INSIGHT_POLICY,hotHeroes } from '../domain/insights.js';
import {normalizeHeroHistoryIndex,normalizeHeroHistoryMonth,heroHistoryFrames} from '../models/heroHistoryArchiveModel.js';

export function createSnapshotService({ base = '/', fetcher = globalThis.fetch, now = Date.now,dailyService } = {}) {
  let manifest, expires = 0, pending;
  const cache = new Map();
  const filePending = new Map();
  let heroManifest,heroManifestExpires=0,heroManifestPending;const heroMonths=new Map();
  async function dailyHistory(filters,start,end){
    if(!dailyService)return {snapshots:[],warnings:[]};
    const warnings=[],snapshots=[];
    try{const archive=await dailyService.get();for(const frame of archive.daily?.frames??[])if(statisticsQuery(frame.filters)===statisticsQuery(filters)&&Date.parse(frame.collectedAt)>=start&&Date.parse(frame.collectedAt)<=end)snapshots.push(expandDailyLight(frame));}catch(error){warnings.push(`Daily hero history: ${error.message}`);}
    try{
      if(now()>=heroManifestExpires){if(!heroManifestPending)heroManifestPending=(async()=>{const response=await fetcher(`${base}data/hero-history/index.json`,{cache:'no-cache',signal:AbortSignal.timeout(12000)});if(response.status===404)return {version:'hero-history-v1',months:[]};if(!response.ok)throw Error(`HTTP ${response.status}`);return normalizeHeroHistoryIndex(await response.json());})();try{heroManifest=await heroManifestPending;heroMonths.clear();heroManifestExpires=now()+300000;}finally{heroManifestPending=null;}}
      const relevant=heroManifest.months.filter(month=>{const first=Date.parse(`${month}-01T00:00:00Z`),last=new Date(first);last.setUTCMonth(last.getUTCMonth()+1);return last.getTime()>=start&&first<=end;});
      for(const month of relevant){if(!heroMonths.has(month)){const response=await fetcher(`${base}data/hero-history/${month}.json`,{cache:'no-cache',signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error(`${month}: HTTP ${response.status}`);heroMonths.set(month,normalizeHeroHistoryMonth(await response.json(),month));}for(const frame of heroHistoryFrames({months:[month],files:heroMonths},filters,start,end))snapshots.push(expandDailyLight(frame));}
    }catch(error){warnings.push(`Long-term hero history: ${error.message}`);}
    return {snapshots,warnings};
  }
  function mergeHistory(stored,daily){
    const byTime=new Map(),metrics=snapshot=>JSON.stringify(snapshot.records.map(record=>[record.hero,record.winRate??null,record.pickRate??null,record.banRate??null]).sort(([a],[b])=>a.localeCompare(b)));
    for(const snapshot of [...daily,...stored]){const rows=byTime.get(snapshot.collectedAt)??[],match=rows.findIndex(row=>metrics(row)===metrics(snapshot));if(match>=0)rows[match]=snapshot;else rows.push(snapshot);byTime.set(snapshot.collectedAt,rows);}
    return [...byTime.values()].flat().sort((a,b)=>Date.parse(a.collectedAt)-Date.parse(b.collectedAt));
  }
  async function json(path) {
    const response = await fetcher(`${base}data/snapshots/${path}`, { signal: AbortSignal.timeout(12000),cache:'no-cache' });
    if (!response.ok) throw new Error(`이전 통계 파일 연결 실패 (${response.status})`);
    return response.json();
  }
  async function index() {
    if (manifest && now() < expires) return manifest;
    if (pending) return pending;
    pending = (async () => {
      const data = await json('index.json');
      if (![1,2].includes(data.schemaVersion) || !Array.isArray(data.snapshots)) throw new Error('스냅샷 목록 형식이 올바르지 않습니다.');
      manifest = data; expires = now() + 600000; return data;
    })();
    try { return await pending; } finally { pending = null; }
  }
  function matches(entry, filters) {
    try { return /^\d{4}-\d{2}-\d{2}T[\dZ.-]+\.json$/.test(entry.file) && isObservationTime(entry.collectedAt) && ['platform','gamemode','region','division','map'].every(key => typeof entry.filters?.[key] === 'string') && statisticsQuery(entry.filters) === statisticsQuery(filters); }
    catch { return false; }
  }
  async function read(entry, filters) {
    if (!cache.has(entry.file)) {
      if (!filePending.has(entry.file)) filePending.set(entry.file, json(entry.file).then(expandSnapshotFile).then(result => { cache.set(entry.file, result); return result; }).finally(() => filePending.delete(entry.file)));
      await filePending.get(entry.file);
    }
    const snapshot = cache.get(entry.file).find(s=>statisticsQuery(s.filters)===statisticsQuery(filters)&&s.collectedAt===entry.collectedAt);
    if(!snapshot)throw new Error('요청 등급의 원본 기록이 파일에 없습니다.');
    if (statisticsQuery(snapshot.filters) !== statisticsQuery(filters) || snapshot.collectedAt !== entry.collectedAt || entry.patch !== undefined && entry.patch !== snapshot.patch) { cache.delete(entry.file); throw new Error('스냅샷 조건 또는 시각이 목록과 다릅니다.'); }
    return snapshot;
  }
  const service = {
    async getHistory(filters, { days = 7, scope = 'range',refresh=false } = {}) {
      if(refresh){expires=0;heroManifestExpires=0;heroMonths.clear();}
      if(isCompositeDivision(filters.division)){
        const parts=await Promise.all(divisionMembers(filters.division).map(division=>service.getHistory({...filters,division},{days,scope})));
        const originals=parts.flatMap(p=>p.snapshots),snapshots=combineDivisionHistory(originals,filters);
        // Preserve evidence of missing observations instead of drawing across a
        // failed component file or an incomplete batch. These contain no values.
        const gaps=parts.flatMap(p=>p.gaps??[]).map(entry=>({...entry,filters:{...filters},reason:'unavailable-component'}));
        const batches=new Map();for(const row of originals)if(row.batchId){if(!batches.has(row.batchId))batches.set(row.batchId,[]);batches.get(row.batchId).push(row);}
        for(const [batchId,rows] of batches)if(!snapshots.some(s=>s.batchId===batchId))gaps.push({batchId,collectedAt:rows.map(s=>s.collectedAt).sort().at(-1),filters:{...filters},reason:'incomplete-or-incompatible-batch'});
        const direct=scope==='patch'?{snapshots:[],warnings:[]}:await dailyHistory(filters,scope==='range'?now()-days*86400000:-Infinity,now());
        return {snapshots:mergeHistory(snapshots,direct.snapshots),warnings:[...parts.flatMap(p=>p.warnings),...direct.warnings],gaps,observedUntil:new Date(now()).toISOString()};
      }
      if (![7,30,90].includes(days)) throw new Error('지원하지 않는 이력 기간입니다.');
      if (!['range','patch','compare'].includes(scope)) throw new Error('지원하지 않는 이력 보기입니다.');
      const data = await index(), end = now(), start = scope === 'range' ? end - days * 86400000 : -Infinity;
      const entries = data.snapshots.filter(entry => matches(entry, filters) && Date.parse(entry.collectedAt) >= start && Date.parse(entry.collectedAt) <= end);
      const snapshots = [], warnings = [], gaps = [];
      for (let i = 0; i < entries.length; i += 8) {
        const group = entries.slice(i, i + 8);
        const results = await Promise.allSettled(group.map(entry => read(entry, filters)));
        results.forEach((result, j) => { if (result.status === 'fulfilled') snapshots.push(result.value); else { warnings.push(`${group[j].collectedAt}: ${result.reason.message}`); gaps.push(group[j]); } });
      }
      const direct=scope==='patch'?{snapshots:[],warnings:[]}:await dailyHistory(filters,start,end);
      return { snapshots:mergeHistory(snapshots,direct.snapshots), warnings:[...warnings,...direct.warnings], gaps, observedUntil: new Date(end).toISOString() };
    },
    async getPatchHistory(filters,events){const history=await service.getHistory(filters,{days:30,scope:'patch'});return {...history,groups:buildPatchObservationGroups({snapshots:history.snapshots,events,filters})};},
    async getPreviousResult(filters,currentAt,current) {
      // The bounded daily archive is the primary HOT source; avoid downloading an
      // ever-growing patch archive when a compatible lightweight baseline exists.
      let dailyArchive;
      if(dailyService){try{dailyArchive=await dailyService.get();const candidates=(dailyArchive.daily?.frames??[]).filter(f=>statisticsQuery(f.filters)===statisticsQuery(filters)&&Date.parse(f.collectedAt)<Date.parse(currentAt)).map(expandDailyLight).sort((a,b)=>Date.parse(b.collectedAt)-Date.parse(a.collectedAt));
       for(const snapshot of candidates){const elapsed=Date.parse(currentAt)-Date.parse(snapshot.collectedAt);if(elapsed<INSIGHT_POLICY.minComparisonMs||elapsed>INSIGHT_POLICY.maxComparisonMs)continue;const check=current?hotHeroes([],current,snapshot):{available:true};if(check.available)return {snapshot,status:'ready',reason:'ready',latestAt:candidates[0]?.collectedAt,warnings:[],rejected:[],source:'daily-light-v3'};}
      }catch{}}
      // Compare against the current observation, never the wall clock. In particular,
      // a cached composite observation can still have a valid seven-day baseline.
      let history,error;try{history=await service.getHistory(filters,{days:7,scope:'compare'});}catch(e){error=e;history={snapshots:[],warnings:[]};}
      if(dailyService){try{const archive=dailyArchive??await dailyService.get();const light=(archive.daily?.frames??[]).filter(f=>statisticsQuery(f.filters)===statisticsQuery(filters)).map(expandDailyLight);const merged=new Map(light.map(f=>[f.collectedAt,f]));for(const f of history.snapshots)merged.set(f.collectedAt,f);history.snapshots=[...merged.values()];if(light.length)error=null;}catch(e){if(!history.snapshots.length)error??=e;}}
      if(error)throw error;
      const past=history.snapshots.filter(s=>Date.parse(s.collectedAt)<Date.parse(currentAt)).sort((a,b)=>Date.parse(b.collectedAt)-Date.parse(a.collectedAt));
      const eligible=past.filter(s=>{const delta=Date.parse(currentAt)-Date.parse(s.collectedAt);return delta>=INSIGHT_POLICY.minComparisonMs&&delta<=INSIGHT_POLICY.maxComparisonMs;});
      const rejected=[];
      for(const snapshot of eligible){
        const check=current?hotHeroes([],current,snapshot):{available:true};
        if(check.available)return {snapshot,status:'ready',reason:'ready',latestAt:past[0]?.collectedAt,warnings:history.warnings,rejected};
        rejected.push({collectedAt:snapshot.collectedAt,reason:check.reason});
      }
      if(history.warnings.length)throw Error(history.warnings.join('; '));
      return {snapshot:null,status:'empty',reason:eligible.length?'incompatible':past.length?'outside-window':'no-history',latestAt:past[0]?.collectedAt,warnings:[],rejected};
    },
    async getPrevious(filters,currentAt,current) {
      return (await service.getPreviousResult(filters,currentAt,current)).snapshot;
    },
  };
  return service;
}
