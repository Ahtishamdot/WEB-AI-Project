<<<<<<< HEAD
import { ArrowRight, CalendarClock, Ticket } from 'lucide-react';
=======
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
import { Link } from 'react-router-dom';
import { formatFee } from '../utils/formatters.js';
import { StateBadge } from './StateBadge.jsx';

<<<<<<< HEAD
export function eventArt({ title, format }) {
  if (/robot/i.test(title)) return 'head';
  if (/cyber|secur|defen/i.test(title)) return 'shield';
  if (/tooling|source|terminal|code/i.test(title)) return 'terminal';
  if (/cloud/i.test(title)) return 'cloud';
  if (/embedded|hardware|\bai\b/i.test(title)) return 'chip';
  return format === 'Workshop' ? 'blocks' : 'trophy';
}

export function EventCard({ event, deadline = false }) {
  const art = eventArt(event);
  const url = '/events/' + encodeURIComponent(event.code);
  return (
    <article className={'event-card art-' + art} data-testid={'event-card-' + event.code}>
      <div className="event-cover">
        <img src={'/art/' + art + '.webp'} alt="" />
        <div className="event-type">
          {event.format}
          <span>{event.code}</span>
        </div>
        <h3>
          <Link to={url}>{event.title}</Link>
        </h3>
        <StateBadge state={event.state} />
      </div>
      <div className="event-bottom">
        <div className="closing">
          <CalendarClock size={18} aria-hidden="true" />
          <div>
            <span>Closing Time</span>
            {event.closingDisplay}
          </div>
        </div>
        <div className="event-actions">
          <strong>
            <Ticket size={17} aria-hidden="true" />
            <span className="sr-only">Entry fee </span>
            {formatFee(event.entryFee)}
          </strong>
          <Link to={url}>
            {deadline ? 'Open Event Details' : 'View Details'} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
=======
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
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
      </div>
    </article>
  );
}
