import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { ClockBadge } from '../components/ClockBadge.jsx';
import { StateBadge } from '../components/StateBadge.jsx';
import { formatFee } from '../utils/formatters.js';

export function OrganizerDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/events/mine')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load organizer dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const counts = data?.counts || { draft: 0, upcoming: 0, open: 0, closed: 0, total: 0 };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Organizer Dashboard</h1>
          <p className="subtitle">Owned event totals by state, including drafts.</p>
        </div>
        <ClockBadge festival={data?.festival} />
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="card">Loading organizer summary...</div>
      ) : (
        <>
          <section className="card">
            <div className="actions-row" style={{ justifyContent: 'space-between', marginBottom: '1rem' }}>
              <h2 style={{ marginBottom: 0 }}>Owned Event Counts</h2>
              <Link className="btn btn-primary btn-sm" to="/manage-events">
                Manage Events
              </Link>
            </div>

            <div className="grid-4">
              <div className="stat-tile">
                <span className="meta-label">Draft</span>
<<<<<<< HEAD
                <div className="stat-value" data-testid="org-count-draft">
                  {counts.draft}
                </div>
              </div>
              <div className="stat-tile">
                <span className="meta-label">Upcoming</span>
                <div className="stat-value" data-testid="org-count-upcoming">
                  {counts.upcoming}
                </div>
              </div>
              <div className="stat-tile">
                <span className="meta-label">Open</span>
                <div className="stat-value" data-testid="org-count-open">
                  {counts.open}
                </div>
              </div>
              <div className="stat-tile">
                <span className="meta-label">Closed</span>
                <div className="stat-value" data-testid="org-count-closed">
                  {counts.closed}
                </div>
=======
                <div className="stat-value" data-testid="org-count-draft">{counts.draft}</div>
              </div>
              <div className="stat-tile">
                <span className="meta-label">Upcoming</span>
                <div className="stat-value" data-testid="org-count-upcoming">{counts.upcoming}</div>
              </div>
              <div className="stat-tile">
                <span className="meta-label">Open</span>
                <div className="stat-value" data-testid="org-count-open">{counts.open}</div>
              </div>
              <div className="stat-tile">
                <span className="meta-label">Closed</span>
                <div className="stat-value" data-testid="org-count-closed">{counts.closed}</div>
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
              </div>
            </div>
            <p className="subtitle" style={{ marginTop: '0.85rem' }}>
              Total Owned Events: <strong>{counts.total}</strong>
            </p>
          </section>

          <section className="card">
            <h2>Your Events</h2>
            {!data?.events?.length ? (
              <div className="empty-state">
                You have not created any events yet. Visit Manage Events to create your first draft.
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Title</th>
                      <th>Format</th>
                      <th>Entry Fee</th>
                      <th>Closing Time</th>
                      <th>State</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.events.map((ev) => (
                      <tr key={ev.code}>
<<<<<<< HEAD
                        <td data-label="Code">
                          <span className="code-chip">{ev.code}</span>
                        </td>
                        <td data-label="Title">{ev.title}</td>
                        <td data-label="Format">{ev.format}</td>
                        <td data-label="Entry Fee">{formatFee(ev.entryFee)}</td>
                        <td data-label="Closing Time">{ev.closingDisplay}</td>
                        <td data-label="State">
=======
                        <td>
                          <span className="code-chip">{ev.code}</span>
                        </td>
                        <td>{ev.title}</td>
                        <td>{ev.format}</td>
                        <td>{formatFee(ev.entryFee)}</td>
                        <td>{ev.closingDisplay}</td>
                        <td>
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
                          <StateBadge state={ev.state} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
