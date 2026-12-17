export function StateBadge({ state }) {
  const lower = String(state || '').toLowerCase();
  const className =
    lower === 'open'
      ? 'badge badge-open'
      : lower === 'upcoming'
      ? 'badge badge-upcoming'
      : lower === 'closed'
      ? 'badge badge-closed'
      : 'badge badge-draft';

  return <span className={className}>{state}</span>;
}
