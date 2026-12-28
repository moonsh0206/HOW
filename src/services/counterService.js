import { COUNTER_RELATIONS } from '../data/counters.js';
import counterDb from '../data/counterDbV02.json' with {type:'json'};
import { normalizeCounters, selectCounters } from '../models/counterModel.js';
import {selectCounterDb,validateCounterDb} from '../models/counterDbModel.js';
const legacyReasons=new Map(COUNTER_RELATIONS.filter(row=>row.counterType==='ability'&&row.status==='reviewed').map(row=>[`${row.heroKey}:${row.counterHeroKey}`,row]));
export function createCounterService(raw = counterDb) {
  let records, error;
  const workbook=raw===counterDb||/^how-counter-v\d+\.\d+$/.test(raw?.version??'');
  try { records = workbook?(validateCounterDb(raw),raw):normalizeCounters(raw); } catch (cause) { records = workbook?null:[]; error = cause.message; }
  return {
    getHeroCounters(heroKey, heroes) {
      const result = workbook&&records?selectCounterDb(records,heroKey,heroes,legacyReasons):selectCounters(records??[],heroKey,heroes);
      return { ...result, status: error ? 'error' : result.counteredBy.length ? 'ready' : 'empty' };
    },
  };
}
