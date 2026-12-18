import {archiveHotSelections} from '../../src/models/hotSelectionModel.js';
import {expandDailyLight} from '../../src/models/dailyLightModel.js';
import {readGraphBundle} from './graphArchive.js';
import {expandSnapshotFile} from '../../src/models/snapshotV2Model.js';
export async function updateHotArchive(daily,heroes,{root='public/data/snapshots'}={}){
 const bundle=await readGraphBundle(root),originals=[...bundle.files.values()].flatMap(bytes=>expandSnapshotFile(JSON.parse(bytes)));
 const selections=archiveHotSelections([...originals,...daily.frames.map(expandDailyLight)],heroes,daily.hotSelections??[]);
 return selections.length?{...daily,hotSelections:selections}:daily;
}
