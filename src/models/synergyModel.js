import counter from '../data/counterDbV02.json' with {type:'json'};

const roles=new Map(counter.heroes.map(row=>[row.heroKey,row.role]));
export function normalizeSynergies(rows){
 if(!Array.isArray(rows))throw new Error('Invalid synergy data');
 const seen=new Set();
 return rows.map(row=>{
  const subject=roles.get(row.subjectHeroId),partner=roles.get(row.partnerHeroId);
  const id=`${row.relationType}|${row.subjectHeroId}|${row.partnerHeroId}`;
  if(!subject||!partner||row.subjectHeroId===row.partnerHeroId||seen.has(id))throw new Error(`Invalid synergy relation: ${id}`);
  if(!['team_synergy','same_role_pair'].includes(row.relationType))throw new Error(`Invalid synergy type: ${id}`);
  if(row.relationType==='same_role_pair'&&(subject==='tank'||subject!==partner))throw new Error(`Wrong-role pair: ${id}`);
  if(row.evidenceUrl){let url;try{url=new URL(row.evidenceUrl);}catch{throw new Error(`Invalid evidence URL: ${id}`);}
   if(url.protocol!=='https:'||!url.hostname||url.username||url.password)throw new Error(`Invalid evidence URL: ${id}`);}
  if(!['candidate','illustrative'].includes(row.reviewStatus)||row.evidencePurpose!=='illustrative-reference-not-statistical-proof'||typeof row.rosterVersion!=='string')throw new Error(`Invalid review data: ${id}`);
  seen.add(id);return {...row};
 });
}
