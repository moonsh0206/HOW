import {t} from '../i18n/i18n.js';
export function rankDiagnosticText(reason){
 const keys={'archive-error':'rank.archiveUnavailable','stale-statistics':'rank.statsUnavailable','archive-empty':'rank.archiveEmpty','archive-unavailable':'rank.archiveUnavailable','cohort-unavailable':'rank.cohortUnavailable','policy-mismatch':'rank.policyMismatch','roster-mismatch':'rank.rosterMismatch','live-roster-mismatch':'rank.rosterMismatch','no-consecutive-baseline':'rank.noBaseline','incomplete-role-baseline':'rank.noBaseline','reporting-day-mismatch':'rank.todayPending','statistics-loading':'rank.todayPending','statistics-unavailable':'rank.statsUnavailable','error':'rank.archiveUnavailable','future-observation':'rank.todayPending','role-all':'rank.roleRequired','sort-ineligible':'rank.sortRequired','ready':'rank.dailyBasis','ready-stored-order':'rank.dailyBasis'};
 return t(keys[reason]??'rank.pending');
}
