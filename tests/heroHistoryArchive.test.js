import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {emptyHeroHistory,mergeHeroHistory,normalizeHeroHistoryMonth} from '../src/models/heroHistoryArchiveModel.js';
import {createSnapshotService} from '../src/services/snapshotService.js';
import {buildMetricHistory} from '../src/models/pickHistoryModel.js';

// Frozen real observations: the operational 14-day HOT file is intentionally mutable.
const source={daily:JSON.parse(await readFile('tests/fixtures/hero-history-daily.json','utf8'))};
const filters=source.daily.frames.find(frame=>frame.date==='2026-12-09'&&frame.filters.division==='diamond_plus').filters;
const now=Date.parse('2026-12-17T00:00:00Z');

test('monthly hero archive preserves real observations when HOT frames expire, without metric invention or cohort mixing',async()=>{
 const saved=mergeHeroHistory(emptyHeroHistory(),source.daily),month=saved.files.get('2026-12');
 assert(month.frames.some(frame=>frame.date==='2026-12-09'));
 const expired={...source.daily,frames:source.daily.frames.filter(frame=>frame.date>='2026-12-15')};
 const later=mergeHeroHistory(saved,expired);assert(later.files.get('2026-12').frames.some(frame=>frame.date==='2026-12-09'));
 assert.throws(()=>normalizeHeroHistoryMonth({...month,frames:[...month.frames,{...month.frames[0],id:'corrupt'}]},'2026-12'));
 const fetcher=async url=>{const path=new URL(url,'https://example.test/').pathname;return new Response(JSON.stringify(path.endsWith('/snapshots/index.json')?{schemaVersion:1,snapshots:[]}:path.endsWith('/hero-history/index.json')?{version:later.version,months:later.months}:path.endsWith('/hero-history/2026-12.json')?later.files.get('2026-12'):{}),{status:path.includes('/hero-history/')&&!/index\.json|2026-12\.json/.test(path)?404:200});};
 const service=createSnapshotService({base:'/',now:()=>now,dailyService:{get:async()=>({...source,daily:expired})},fetcher});
 const history=await service.getHistory(filters,{days:90});
 assert(history.snapshots.some(frame=>frame.collectedAt.startsWith('2026-12-09')));
 assert.equal(new Set(history.snapshots.map(frame=>frame.collectedAt)).size,history.snapshots.length);
 assert(history.snapshots.every(frame=>frame.filters.division===filters.division&&frame.filters.map==='all'));
 assert.equal((await service.getHistory({...filters,region:'europe'},{days:90})).snapshots.length,0);
 assert.equal((await service.getHistory({...filters,map:'busan'},{days:90})).snapshots.length,0);
 const old=history.snapshots.find(frame=>frame.collectedAt.startsWith('2026-12-09'));
 assert(old.records.some(record=>record.hero==='ashe'));
 const first=history.snapshots.find(frame=>frame.collectedAt.startsWith('2026-12-06'));
 assert(first.records.every(record=>!Object.hasOwn(record,'banRate')));
 assert.equal(buildMetricHistory([first],'ashe',filters,{metric:'banRate',now,all:true}).points.length,0);
 assert.equal(buildMetricHistory(history.snapshots,'hudson',filters,{metric:'winRate',now,all:true}).points.some(point=>point.collectedAt.startsWith('2026-12-09')),false);
 assert(buildMetricHistory(history.snapshots,'hudson',filters,{metric:'winRate',now,all:true}).points.some(point=>point.collectedAt.startsWith('2026-12-13')));
 assert.equal((await service.getHistory(filters,{days:7})).snapshots.some(frame=>frame.collectedAt.startsWith('2026-12-09')),false);
 assert((await service.getHistory(filters,{days:30})).snapshots.some(frame=>frame.collectedAt.startsWith('2026-12-09')));
});

test('archive rejects changed source bytes for an existing observation id',()=>{
 const saved=mergeHeroHistory(emptyHeroHistory(),source.daily),changed=structuredClone(source.daily);changed.frames[0].rates[0][0]=17;
 assert.throws(()=>mergeHeroHistory(saved,changed),/conflict/);
});
test('same-time conflicting hero values remain visible to quality policy instead of being silently joined',async()=>{
 const saved=mergeHeroHistory(emptyHeroHistory(),source.daily),month=structuredClone(saved.files.get('2026-12'));
 const frame=month.frames.find(row=>row.date==='2026-12-16'&&row.filters.division==='diamond_plus'),index=frame.heroes.indexOf('ashe');frame.rates[index][0]+=1;
 const service=createSnapshotService({base:'/',now:()=>now,dailyService:{get:async()=>source},fetcher:async url=>new Response(JSON.stringify(url.endsWith('/snapshots/index.json')?{schemaVersion:1,snapshots:[]}:url.endsWith('/hero-history/index.json')?{version:'hero-history-v1',months:['2026-12']}:month))});
 const history=await service.getHistory(filters,{days:7}),duplicate=history.snapshots.filter(row=>row.collectedAt===frame.collectedAt);
 assert.equal(duplicate.length,2);assert.notEqual(duplicate[0].records.find(row=>row.hero==='ashe').winRate,duplicate[1].records.find(row=>row.hero==='ashe').winRate);
});
