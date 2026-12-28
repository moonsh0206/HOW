const DAY = 86400000;
export function kstDay(time) {
  return new Date(time + 9 * 3600000).toISOString().slice(0, 10);
}
export function kstCalendarStart(now, days) {
  const today = kstDay(now);
  return Date.parse(`${today}T00:00:00+09:00`) - (days - 1) * DAY;
}
