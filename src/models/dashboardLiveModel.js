const time=value=>typeof value==='string'&&/(Z|[+-]\d\d:\d\d)$/.test(value)?Date.parse(value):NaN;
export function liveEvent(data,now=Date.now()){
 if(!data||data.schemaVersion!==1)return null;
 for(const [key,kind] of [['competitiveDrive','drive'],['competitiveSeason','season']]){
  const row=data[key];if(row?.active!==true)continue;
  const start=time(row.startAt),end=time(row.featuredUntil??row.endAt);
  // A featured season must have a finite window too, so a forgotten switch expires.
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||now<start||now>=end)continue;
  return {kind,startAt:row.startAt,endAt:row.featuredUntil??row.endAt,title:typeof row.title==='string'?row.title:null,seasonNumber:Number.isInteger(row.seasonNumber)?row.seasonNumber:null};
 }
 return null;
}
export function remainingParts(end,now=Date.now()){
 const minutes=Math.max(0,Math.ceil((Date.parse(end)-now)/60000));
 return {days:Math.floor(minutes/1440),hours:Math.floor(minutes%1440/60),minutes:minutes%60};
}
