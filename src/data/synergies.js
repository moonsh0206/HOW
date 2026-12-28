import database from './synergyDbV1.json' with {type:'json'};
import counter from './counterDbV02.json' with {type:'json'};

// The source workbook's first sheet owns direction and order. Never infer a reverse relation.
export const SYNERGIES=Object.freeze(database.relations);
export const SYNERGY_REVIEW=Object.freeze(counter.heroes.map(({heroKey})=>({
 heroKey, sourceDate:database.sourceDate,
 status:SYNERGIES.some(row=>row.subjectHeroId===heroKey)?'candidate':'insufficient-evidence'
})));
