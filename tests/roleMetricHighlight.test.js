import test from 'node:test';
import assert from 'node:assert/strict';
import {topRoleMetric} from '../src/models/roleMetricHighlight.js';
const filters={platform:'pc',gamemode:'competitive',region:'asia',division:'diamond_plus',map:'all'};
test('role metric emphasis uses one cohort, excludes null, and preserves ties',()=>{
 const roster=['a','b','c','d','e','f','g','h'].map(key=>({key,role:'damage'}));
 const records=roster.map((h,i)=>({hero:h.key,winRate:50-i,pickRate:i,banRate:i===7?null:7-i}));
 const statistics={filters,records};
 assert(topRoleMetric(roster[0],'winRate',statistics,filters,roster));
 assert(!topRoleMetric(roster[0],'pickRate',statistics,filters,roster));
 assert(!topRoleMetric(roster[7],'banRate',statistics,filters,roster));
 records[2].winRate=records[1].winRate;
 assert(topRoleMetric(roster[2],'winRate',statistics,filters,roster));
 assert(!topRoleMetric(roster[0],'winRate',statistics,{...filters,region:'europe'},roster));
});
