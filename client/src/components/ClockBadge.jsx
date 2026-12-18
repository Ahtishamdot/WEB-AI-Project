<<<<<<< HEAD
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
=======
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
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
  );
}
