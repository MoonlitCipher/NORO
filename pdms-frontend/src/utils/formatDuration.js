/**
 * Format duration minutes cleanly into day/days, hours, and minutes:
 * - under 60 mins: e.g. "18 mins", "1 min"
 * - under 24 hrs: e.g. "1 hr", "2 hrs 15 mins"
 * - 24 hrs (1440 mins) or more: "1 day 0 hrs 22 mins", "2 days 3 hrs 10 mins"
 */
export function formatDuration(minutes, fallbackMins = 20) {
  const numeric = Number(minutes);
  const total = Math.max(1, Math.round(Number.isFinite(numeric) && numeric > 0 ? numeric : fallbackMins));

  if (total < 60) {
    return `${total} ${total === 1 ? "min" : "mins"}`;
  }

  if (total < 1440) {
    const hrs = Math.floor(total / 60);
    const rem = total % 60;
    const hrsText = `${hrs} ${hrs === 1 ? "hr" : "hrs"}`;
    if (rem === 0) return hrsText;
    return `${hrsText} ${rem} ${rem === 1 ? "min" : "mins"}`;
  }

  const days = Math.floor(total / 1440);
  const remAfterDays = total % 1440;
  const hrs = Math.floor(remAfterDays / 60);
  const mins = remAfterDays % 60;

  const dayText = `${days} ${days === 1 ? "day" : "days"}`;
  const hrsText = `${hrs} ${hrs === 1 ? "hr" : "hrs"}`;
  const minsText = `${mins} ${mins === 1 ? "min" : "mins"}`;

  return `${dayText} ${hrsText} ${minsText}`;
}
