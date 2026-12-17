export function formatDatesRange(dates) {
  if (!Array.isArray(dates) || dates.length === 0) return 'Not configured';
  if (dates.length === 1) return dates[0];
  return `${dates[0]} to ${dates[dates.length - 1]} (${dates.join(', ')})`;
}

export function formatFee(entryFee) {
  if (entryFee === 0) return 'PKR 0';
  return `PKR ${Number(entryFee).toLocaleString('en-PK')}`;
}
