export function validateOfficialPassiveClassification(rows){
 for(const hero of rows??[])for(const lang of ['ko','en','ja']){
  const detail=hero.details?.[lang];
  const passives=detail?.abilities?.filter(ability=>ability.kind==='passive')??[];
  if(detail?.passiveClassification==='verified'&&passives.length!==1||
     detail?.passiveClassification==='review-required'&&passives.length||
     passives.some(ability=>!ability.name||!ability.description))
   throw Error(`Official passive classification mismatch: ${hero.key}/${lang}`);
 }
 return rows;
}
