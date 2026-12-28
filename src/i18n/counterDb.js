const entries={
 'counter.title':['카운터 영웅','Counter heroes','カウンターヒーロー'],
 'counter.priority':['우선 카운터','Priority counters','優先カウンター'],
 'counter.conditional':['상황별 카운터','Situational counters','状況別カウンター'],
 'counter.reason':['이유','Reason','理由'],
 'counter.officialAbilities':['공식 기술 ↗','Official abilities ↗','公式アビリティ ↗'],
 'counter.method':['HOW 상성 안내 ⓘ','About HOW matchups ⓘ','HOWの相性について ⓘ'],
 'counter.methodText':['사용자가 정리한 방향성 상성 후보입니다. 영웅 기술과 전술적 조건을 참고하며 실측 승률이나 확정된 우위를 뜻하지 않습니다.','These directed matchup candidates were curated by a user. They refer to abilities and tactical conditions, not measured win rates or guaranteed advantages.','ユーザーが整理した方向性のある相性候補です。アビリティと戦術的な条件を参考にしており、実測勝率や確定的な優位を示すものではありません。'],
 'counter.empty':['등록된 카운터가 없습니다.','No counter heroes are listed.','登録されたカウンターはいません。'],
 'counter.error':['카운터 정보를 표시할 수 없습니다.','Counter information is unavailable.','カウンター情報を表示できません。'],
};
export const ko=Object.fromEntries(Object.entries(entries).map(([key,values])=>[key,values[0]]));
export const en=Object.fromEntries(Object.entries(entries).map(([key,values])=>[key,values[1]]));
export const ja=Object.fromEntries(Object.entries(entries).map(([key,values])=>[key,values[2]]));
