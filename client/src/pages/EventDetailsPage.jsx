import {EventRegistration} from './RegistrationPages.jsx';
import { ArrowLeft, UsersRound, UserRound, CalendarClock, CalendarCheck2, Ticket } from 'lucide-react';
import { eventArt } from '../components/EventCard.jsx';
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
        <section className={'details card art-' + eventArt(event)}>
          <div className="detail-art" aria-hidden="true">
            <img src={'/art/' + eventArt(event) + '.webp'} alt="" />
          </div>
          <div className="detail-copy">
            <div className="actions-row">
              <span className="code-chip">{event.code}</span>
              <span className="badge badge-format">{event.format}</span>
              <StateBadge state={event.state} />
            </div>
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
            {user?.role==='participant'&&<EventRegistration event={event}/>}
            {user?.role!=='participant'&&<p>{event.vacancies} vacancies · {event.queueSize} waiting</p>}
            {user?.role==='organizer'&&event.organizer.id===user.id&&<Link className="btn btn-primary" to={'/organizer/claims/'+event.code}>Inspect claims</Link>}
            <Link className="btn btn-secondary btn-sm" to="/events">
              <ArrowLeft aria-hidden="true" size={17} />
              Back to Events
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
