import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { ClockBadge } from '../components/ClockBadge.jsx';
import { EventCard } from '../components/EventCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useFestival } from '../context/FestivalContext.jsx';

export function ParticipantDashboardPage() {
  const { user } = useAuth();
  const { festival } = useFestival();
  const [registration,setRegistration]=useState(null);
  useEffect(()=>{apiRequest("/registration/me").then(setRegistration).catch(()=>{});},[]);
  const [openEvents, setOpenEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/events?state=Open&limit=50')
      .then((data) => {
        if (active) setOpenEvents(data.events || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load open events.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Participant Dashboard</h1>
          <p className="subtitle">Open registration windows and your participant profile summary.</p>
        </div>
        <ClockBadge festival={festival} />
      </div>

      <section className="card">
        <div className="grid-3">
          <div className="stat-tile"><span>Confirmed entries</span><strong>{registration?registration.confirmed+"/4":"—"}</strong></div>
          <div className="stat-tile"><span>Remaining allowance</span><strong>{registration?.remaining??"—"}</strong></div>
          <div className="stat-tile"><span>Unread notices</span><strong>{registration?.unread??"—"}</strong></div>
        </div>
        <div className="registration-nav"><Link className="btn btn-primary" to="/participant/entries">My Entries</Link><Link className="btn btn-secondary" to="/participant/teams">My Teams & Invitations</Link><Link className="btn btn-secondary" to="/participant/notices">Notices</Link></div>
      </section>
      <section className="card">
        <div className="actions-row" style={{ justifyContent: 'space-between', marginBottom: '0.75rem' }}>
          <h2 style={{ marginBottom: 0 }}>Personal Details</h2>
          <Link className="btn btn-secondary btn-sm" to="/profile">
            My Profile
          </Link>
        </div>
        <div className="grid-4">
          <div className="stat-tile">
            <span className="meta-label">Name</span>
            <strong>{user?.name}</strong>
          </div>
          <div className="stat-tile">
            <span className="meta-label">Email</span>
            <strong>{user?.email}</strong>
          </div>
          <div className="stat-tile">
            <span className="meta-label">University</span>
            <strong>{user?.university}</strong>
          </div>
          <div className="stat-tile">
            <span className="meta-label">Academic Division</span>
            <strong>Division {user?.academicDivision}</strong>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="actions-row" style={{ justifyContent: 'space-between', marginBottom: '0.85rem' }}>
          <h2 style={{ marginBottom: 0 }}>Open Events ({openEvents.length})</h2>
          <Link className="btn btn-secondary btn-sm" to="/events?state=Open">
            Browse Events
          </Link>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <p>Loading open events...</p>
        ) : openEvents.length === 0 ? (
          <div className="empty-state">There are currently no open events.</div>
        ) : (
          <div className="grid-3">
            {openEvents.map((ev) => (
              <EventCard key={ev.code} event={ev} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
