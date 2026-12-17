import { Link } from 'react-router-dom';
import { formatFee } from '../utils/formatters.js';
import { StateBadge } from './StateBadge.jsx';

export function EventCard({ event }) {
  return (
    <article className="event-card" data-testid={`event-card-${event.code}`}>
      <div>
        <div className="event-card-top">
          <span className="code-chip">{event.code}</span>
          <div className="actions-row">
            <span className="badge badge-format">{event.format}</span>
            <StateBadge state={event.state} />
          </div>
        </div>
        <h3 style={{ marginTop: '0.65rem', marginBottom: '0.5rem', fontSize: '1.1rem' }}>
          <Link to={`/events/${encodeURIComponent(event.code)}`}>{event.title}</Link>
        </h3>
      </div>

      <div className="event-meta-list">
        <div>
          <span>Entry Fee: </span>
          <strong>{formatFee(event.entryFee)}</strong>
        </div>
        <div>
          <span>Closing Time: </span>
          <strong>{event.closingDisplay}</strong>
        </div>
      </div>

      <div>
        <Link className="btn btn-secondary btn-sm" to={`/events/${encodeURIComponent(event.code)}`}>
          View Details
        </Link>
      </div>
    </article>
  );
}
