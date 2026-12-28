import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import path from 'node:path';

// Main's Pages workflow runs the complete suite. Data-only schedules run the
// shared roster/publication contract plus the tests for the data they change.
const common=['perkCoverage','japanese','patchAutomation','pages','pagesArtifact','pagesRevisionHandoff'];
const specific={
 ranks:['dailyRank','lightweightRanks','rankRepair','ranked','autoSaveReliability','dataCollectionV3','graphArchive','graphConsistency'],
 graph:['graphArchive','graphCollection','graphConsistency','roleMeanDailyMigration','roleHistoryRosterRecovery','autoSaveReliability'],
 patch:['officialPatchV2','officialPatches','officialLocaleDecember','patchCollection','patchDisclosure','systemPatches'],
 shop:['shopRetry','shopCarousel'],
 events:['competitiveEvents','dashboardLive','seasonTypography']
};
export function automationTestFiles(kind){
 if(!Object.hasOwn(specific,kind))throw Error(`Unknown automation test plan: ${kind}`);
 return [...new Set([...common,...specific[kind]])].map(name=>`tests/${name}.test.js`);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const files=automationTestFiles(process.argv[2]);
 console.log(`Automation gate ${process.argv[2]}: ${files.join(', ')}`);
 const result=spawnSync(process.execPath,['--test',...files],{stdio:'inherit'});
 if(result.error)throw result.error;
 process.exitCode=result.status??1;
}
