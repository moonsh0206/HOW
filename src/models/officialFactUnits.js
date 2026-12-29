// Display units belong to the reader's language; stored facts keep canonical units.
export function officialFactUnit(unit,language){
 const labels={s:{ko:'초',en:'s',ja:'秒'},rounds:{ko:'발',en:' rounds',ja:'発'},m:{ko:'m',en:'m',ja:'m'},'°':{ko:'°',en:'°',ja:'°'}};
 return labels[unit]?.[language]??unit??'';
}
