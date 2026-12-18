import { Clock3 } from 'lucide-react';

export function ClockBadge({ festival }) {
  return (
    <div className="clock-pill" data-testid={festival?.configured ? 'festival-clock' : undefined}>
      <Clock3 size={19} aria-hidden="true" />
      <div>
        <span>Festival Clock</span>
        {festival?.configured ? festival.clockDisplay : 'Not configured'}
      </div>
    </div>
  );
}
