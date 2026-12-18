export function formatDatesRange(dates) {
  if (!Array.isArray(dates) || dates.length === 0) return 'Not configured';
  const date = (iso) => new Date(iso + 'T00:00:00Z');
  const formatter = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return formatter.formatRange(date(dates[0]), date(dates[dates.length - 1]));
}

export function formatFee(entryFee) {
  if (entryFee === 0) return 'PKR 0';
  return `PKR ${Number(entryFee).toLocaleString('en-PK')}`;
}
