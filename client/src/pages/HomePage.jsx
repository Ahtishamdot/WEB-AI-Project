import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
<<<<<<< HEAD
import { ArrowRight, CalendarDays, Layers3 } from 'lucide-react';
import { EventCard } from '../components/EventCard.jsx';
import { getRoleLandingPath, useAuth } from '../context/AuthContext.jsx';
import { formatDatesRange } from '../utils/formatters.js';
=======
import { ClockBadge } from '../components/ClockBadge.jsx';
import { StateBadge } from '../components/StateBadge.jsx';
import { getRoleLandingPath, useAuth } from '../context/AuthContext.jsx';
import { formatDatesRange, formatFee } from '../utils/formatters.js';
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac

export function HomePage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/events/home')
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load festival summary.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const festival = summary?.festival;
<<<<<<< HEAD
  const title = festival?.configured ? festival.title : 'Festival Configuration Pending';
  const year = title.match(/\s(\d{4})$/)?.[1];

  if (error)
    return (
      <div className="alert alert-error" role="alert">
        {error}
      </div>
    );
  if (loading)
    return (
      <div className="loading" role="status">
        Loading festival overview...
      </div>
    );

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-art hero-left" aria-hidden="true">
          <i className="spark" />
          <i className="bubble" />
          <img src="/art/code.webp" alt="" />
        </div>
        <div className="hero-content">
          <div className="eyebrow">Profile ID · {festival?.profileId || 'P08'}</div>
          <h1>
            {year ? (
              <>
                {title.slice(0, -4)}
                <span>{year}</span>
              </>
            ) : (
              title
            )}
          </h1>
          <div className="hero-info">
            <span title={festival?.dates?.join(', ')}>
              <CalendarDays />
              {formatDatesRange(festival?.dates)}
            </span>
            <span>
              <Layers3 />
              {summary?.totalPublished ?? 0} Published {summary?.totalPublished === 1 ? 'Event' : 'Events'}
            </span>
          </div>
          <div className="actions-row">
            <Link className="btn btn-primary" to="/events">
              Browse Events <ArrowRight size={19} aria-hidden="true" />
            </Link>
            {user ? (
              <Link className="btn btn-secondary" to={getRoleLandingPath(user.role)}>
                Go to {user.role === 'judge' ? 'My Profile' : user.role + ' workspace'}
              </Link>
            ) : (
              <div className="mobile-auth">
                <Link to="/register">Register</Link>
                <Link to="/sign-in">Sign In</Link>
              </div>
            )}
          </div>
        </div>
        <div className="hero-art hero-right" aria-hidden="true">
          <i className="spark" />
          <i className="bubble" />
          <img src="/art/robot.webp" alt="" />
        </div>
      </section>

      <section className="deadlines">
        <div className="section-head">
          <h2>
            <span className="sr-only">Next Three </span>Registration Deadlines
          </h2>
          <Link to="/events">
            View all events <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        {!summary?.upcomingDeadlines?.length ? (
          <div className="empty-state">No published events are closing after the current festival time.</div>
        ) : (
          <div className="grid-3">
            {summary.upcomingDeadlines.map((ev) => (
              <EventCard key={ev.code} event={ev} deadline />
            ))}
          </div>
        )}
      </section>
=======

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Home</h1>
          <p className="subtitle">Three-day University Technology Festival portal and event deadlines.</p>
        </div>
        <ClockBadge festival={festival} />
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="card">Loading festival overview...</div>
      ) : (
        <>
          <section className="card hero-card">
            <div className="actions-row" style={{ justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <span className="brand-pill">Profile ID: {festival?.profileId || 'P08'}</span>
            </div>
            <h2 style={{ fontSize: '1.7rem', marginBottom: '0.9rem' }}>
              {festival?.configured ? festival.title : 'Festival Configuration Pending'}
            </h2>

            <div className="grid-4" style={{ marginBottom: '1.25rem' }}>
              <div className="stat-tile">
                <span className="meta-label">Festival Dates</span>
                <div className="stat-value" style={{ fontSize: '1rem' }}>
                  {festival?.configured ? formatDatesRange(festival.dates) : 'Not configured'}
                </div>
              </div>
              <div className="stat-tile">
                <span className="meta-label">Profile ID</span>
                <div className="stat-value">{festival?.profileId || 'P08'}</div>
              </div>
              <div className="stat-tile">
                <span className="meta-label">Current Festival Time</span>
                <div className="stat-value" style={{ fontSize: '1rem' }}>
                  {festival?.configured ? festival.clockDisplay : 'Not set'}
                </div>
              </div>
              <div className="stat-tile">
                <span className="meta-label">Total Published Events</span>
                <div className="stat-value">{summary?.totalPublished ?? 0}</div>
              </div>
            </div>

            <div className="actions-row">
              <Link className="btn btn-amber" to="/events">
                Browse Events
              </Link>
              {!user ? (
                <>
                  <Link className="btn btn-secondary" to="/register">
                    Register
                  </Link>
                  <Link className="btn btn-secondary" to="/sign-in">
                    Sign In
                  </Link>
                </>
              ) : (
                <Link className="btn btn-secondary" to={getRoleLandingPath(user.role)}>
                  Go to {user.role === 'judge' ? 'My Profile' : `${user.role} workspace`}
                </Link>
              )}
            </div>
          </section>

          <section className="card">
            <h2>Next Three Registration Deadlines</h2>
            <p className="subtitle" style={{ marginBottom: '1rem' }}>
              Published events closing strictly after the current festival time, earliest closing first.
            </p>

            {!summary?.upcomingDeadlines?.length ? (
              <div className="empty-state">
                No published events are closing after the current festival time.
              </div>
            ) : (
              <div className="grid-3">
                {summary.upcomingDeadlines.map((ev) => (
                  <article key={ev.code} className="event-card">
                    <div>
                      <div className="event-card-top">
                        <span className="code-chip">{ev.code}</span>
                        <div className="actions-row">
                          <span className="badge badge-format">{ev.format}</span>
                          <StateBadge state={ev.state} />
                        </div>
                      </div>
                      <h3 style={{ marginTop: '0.65rem', marginBottom: '0.45rem', fontSize: '1.08rem' }}>
                        <Link to={`/events/${encodeURIComponent(ev.code)}`}>{ev.title}</Link>
                      </h3>
                    </div>
                    <div className="event-meta-list">
                      <div>
                        <span>Entry Fee: </span>
                        <strong>{formatFee(ev.entryFee)}</strong>
                      </div>
                      <div>
                        <span>Closing Time: </span>
                        <strong>{ev.closingDisplay}</strong>
                      </div>
                    </div>
                    <div>
                      <Link className="btn btn-secondary btn-sm" to={`/events/${encodeURIComponent(ev.code)}`}>
                        Open Event Details
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
    </div>
  );
}
