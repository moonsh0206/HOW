import {SYNERGIES} from '../data/synergies.js';
import {normalizeSynergies} from '../models/synergyModel.js';
import counter from '../data/counterDbV02.json' with {type:'json'};

const roles=new Map(counter.heroes.map(row=>[row.heroKey,row.role]));
export function createSynergyService(rows=SYNERGIES){
 let data;try{data=normalizeSynergies(rows);}catch{return {getHeroSynergies:()=>({status:'error',allies:[],supportPairs:[]})};}
 return {getHeroSynergies(key,heroes){
  const byKey=new Map(heroes.map(hero=>[hero.key,hero]));
  const match=(type)=>data.filter(row=>row.subjectHeroId===key&&row.relationType===type&&byKey.has(row.partnerHeroId)).map(row=>({
   ...row,allyHeroKey:row.partnerHeroId,name:byKey.get(row.partnerHeroId).name,portrait:byKey.get(row.partnerHeroId).portrait
  }));
  const allies=match('team_synergy');
  const supportPairs=roles.get(key)==='support'?match('same_role_pair'):[];
  const damagePairCandidates=roles.get(key)==='damage'?match('same_role_pair'):[];
  return {status:allies.length||supportPairs.length||damagePairCandidates.length?'ready':'empty',allies,supportPairs,damagePairCandidates};
 }};
}
