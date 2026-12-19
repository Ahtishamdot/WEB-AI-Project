import { ArrowRight, CalendarClock, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatFee } from '../utils/formatters.js';
import { StateBadge } from './StateBadge.jsx';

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
        {event.vacancies!==undefined&&<p className="event-metrics">{event.vacancies} vacancies · {event.queueSize} waiting{event.myEntry&&" · "+event.myEntry.status}</p>}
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
      </div>
    </article>
  );
}
