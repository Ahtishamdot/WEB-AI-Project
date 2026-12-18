import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { ArrowRight, CalendarDays, Layers3 } from 'lucide-react';
import { EventCard } from '../components/EventCard.jsx';
import { getRoleLandingPath, useAuth } from '../context/AuthContext.jsx';
import { formatDatesRange } from '../utils/formatters.js';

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
    </div>
  );
}
