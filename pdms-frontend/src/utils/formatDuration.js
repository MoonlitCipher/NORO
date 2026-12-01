/**
 * Format duration minutes cleanly into hours and minutes (e.g., 1462 -> "24 hrs 22 mins", 18 -> "18 mins").
 */
export function formatDuration(minutes, fallbackMins = 20) {
  const numeric = Number(minutes);
  const total = Math.max(1, Math.round(Number.isFinite(numeric) && numeric > 0 ? numeric : fallbackMins));

  if (total < 60) {
    return `${total} ${total === 1 ? "min" : "mins"}`;
  }

  const hrs = Math.floor(total / 60);
  const rem = total % 60;
  const hrsText = `${hrs} ${hrs === 1 ? "hr" : "hrs"}`;

  if (rem === 0) {
    return hrsText;
  }

  return `${hrsText} ${rem} ${rem === 1 ? "min" : "mins"}`;
}

