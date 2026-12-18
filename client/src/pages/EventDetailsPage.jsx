<<<<<<< HEAD
import { ArrowLeft, UsersRound, UserRound, CalendarClock, CalendarCheck2, Ticket } from 'lucide-react';
import { eventArt } from '../components/EventCard.jsx';
=======
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { ClockBadge } from '../components/ClockBadge.jsx';
import { StateBadge } from '../components/StateBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useFestival } from '../context/FestivalContext.jsx';
import { formatFee } from '../utils/formatters.js';

export function EventDetailsPage() {
  const { code } = useParams();
  const { user } = useAuth();
  const { festival } = useFestival();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    apiRequest(`/events/${encodeURIComponent(code)}`)
      .then((data) => {
        if (active) setEvent(data.event);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load event details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [code, user?.id]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Event Details</h1>
<<<<<<< HEAD
=======
          <p className="subtitle">Public specification and registration state for event {code}.</p>
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
        </div>
        <ClockBadge festival={festival} />
      </div>

      {loading ? (
        <div className="card">Loading event details...</div>
      ) : error ? (
        <div className="card">
          <div className="alert alert-error" role="alert">
            {error}
          </div>
          <Link className="btn btn-secondary" to="/events">
            Browse Events
          </Link>
        </div>
      ) : (
<<<<<<< HEAD
        <section className={'details card art-' + eventArt(event)}>
          <div className="detail-art" aria-hidden="true">
            <img src={'/art/' + eventArt(event) + '.webp'} alt="" />
          </div>
          <div className="detail-copy">
=======
        <section className="card">
          <div className="actions-row" style={{ justifyContent: 'space-between', marginBottom: '0.85rem' }}>
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
            <div className="actions-row">
              <span className="code-chip">{event.code}</span>
              <span className="badge badge-format">{event.format}</span>
              <StateBadge state={event.state} />
            </div>
<<<<<<< HEAD
            <h2>{event.title}</h2>
            <p>{event.description}</p>
            <dl>
              <div>
                <dt>
                  <UsersRound />
                  Capacity
                </dt>
                <dd>
                  {event.capacity} {event.capacity === 1 ? 'entry' : 'entries'} (
                  {event.format === 'Workshop' ? 'attendee' : 'competition team'})
                </dd>
              </div>
              <div>
                <dt>
                  <Ticket />
                  Entry Fee
                </dt>
                <dd>{formatFee(event.entryFee)}</dd>
              </div>
              <div>
                <dt>
                  <CalendarClock />
                  Opening Time
                </dt>
                <dd>{event.openingDisplay}</dd>
              </div>
              <div>
                <dt>
                  <CalendarCheck2 />
                  Closing Time
                </dt>
                <dd>{event.closingDisplay}</dd>
              </div>
              <div>
                <dt>
                  <UserRound />
                  Organizer
                </dt>
                <dd>{event.organizerName}</dd>
              </div>
            </dl>
            <Link className="btn btn-secondary btn-sm" to="/events">
              <ArrowLeft aria-hidden="true" size={17} />
              Back to Events
            </Link>
          </div>
=======
            <Link className="btn btn-secondary btn-sm" to="/events">
              Back to Events
            </Link>
          </div>

          <h2 style={{ marginBottom: '0.6rem' }}>{event.title}</h2>
          <p style={{ marginTop: 0, marginBottom: '1.25rem', color: 'var(--text)' }}>{event.description}</p>

          <div className="grid-3">
            <div className="stat-tile">
              <span className="meta-label">Code</span>
              <div className="mono" style={{ fontWeight: 600 }}>
                {event.code}
              </div>
            </div>
            <div className="stat-tile">
              <span className="meta-label">Format</span>
              <div style={{ fontWeight: 600 }}>{event.format}</div>
            </div>
            <div className="stat-tile">
              <span className="meta-label">State</span>
              <div>
                <StateBadge state={event.state} />
              </div>
            </div>
            <div className="stat-tile">
              <span className="meta-label">Capacity</span>
              <div style={{ fontWeight: 600 }}>
                {event.capacity} {event.capacity === 1 ? 'entry' : 'entries'} (
                {event.format === 'Workshop' ? 'attendee' : 'competition team'})
              </div>
            </div>
            <div className="stat-tile">
              <span className="meta-label">Entry Fee</span>
              <div style={{ fontWeight: 600 }}>{formatFee(event.entryFee)}</div>
            </div>
            <div className="stat-tile">
              <span className="meta-label">Organizer</span>
              <div style={{ fontWeight: 600 }}>{event.organizerName}</div>
            </div>
            <div className="stat-tile">
              <span className="meta-label">Opening Time</span>
              <div style={{ fontWeight: 600 }}>{event.openingDisplay}</div>
            </div>
            <div className="stat-tile">
              <span className="meta-label">Closing Time</span>
              <div style={{ fontWeight: 600 }}>{event.closingDisplay}</div>
            </div>
          </div>
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
        </section>
      )}
    </div>
  );
}
