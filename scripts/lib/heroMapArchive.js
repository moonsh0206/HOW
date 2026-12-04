import {normalizeHeroMapArchive} from '../../src/services/heroMapArchiveSource.js';
import {HERO_MAP_POLICY} from '../../src/models/heroMapRecommendationModel.js';
import {statisticsQuery,DEFAULT_FILTERS} from '../../src/models/statisticsModel.js';
export function buildHeroMapArchive(batch,filters,{now=Date.now()}={}){
 if(statisticsQuery(filters)!==statisticsQuery(DEFAULT_FILTERS)||batch.partial||batch.failures?.length)throw Error('Only a complete default cohort can be archived');
 const raw={schemaVersion:1,provider:'overfast',policyVersion:HERO_MAP_POLICY.version,filters,generatedAt:new Date(now).toISOString(),maps:batch.maps,frames:batch.frames.map(({filters,records,provenance,fetchedAt,expiresAt,source,patch,statisticsWindow,observationStart})=>({filters,records,provenance,fetchedAt,expiresAt,source,patch,statisticsWindow,observationStart}))};
 normalizeHeroMapArchive(raw,filters,{now});return raw;
}
