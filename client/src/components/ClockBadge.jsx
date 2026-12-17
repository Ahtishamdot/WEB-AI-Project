import { Clock } from 'lucide-react';

export function ClockBadge({ festival }) {
  if (!festival?.configured) {
    return (
      <span className="clock-pill">
        <Clock size={15} />
        <span>Festival Clock: Not configured</span>
      </span>
    );
  }
  return (
    <span className="clock-pill" data-testid="festival-clock">
      <Clock size={15} />
      <span>Festival Clock: {festival.clockDisplay}</span>
    </span>
  );
}
