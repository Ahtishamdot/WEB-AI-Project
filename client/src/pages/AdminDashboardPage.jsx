import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';
import { ClockBadge } from '../components/ClockBadge.jsx';
import { useFestival } from '../context/FestivalContext.jsx';
import { formatDatesRange } from '../utils/formatters.js';

export function AdminDashboardPage() {
  const { refreshFestival } = useFestival();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [firstDate, setFirstDate] = useState('');
  const [initialClock, setInitialClock] = useState('');
  const [nextClock, setNextClock] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [savingConfig, setSavingConfig] = useState(false);
  const [advancingClock, setAdvancingClock] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/festival/admin-summary');
      setSummary(res);
      if (res.festival?.configured) {
        setTitle(res.festival.title);
        setFirstDate(res.festival.firstDate);
        setNextClock(res.festival.clockInput);
      }
    } catch (err) {
      setError(err.message || 'Failed to load admin summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSavingConfig(true);
    try {
      await apiRequest('/festival', {
        method: 'PUT',
        body: {
          title,
          firstDate,
          ...(!summary?.festival?.configured ? { initialClock } : {}),
        },
      });
      setSuccess('Festival configuration saved.');
      await Promise.all([loadSummary(), refreshFestival()]);
    } catch (err) {
      setError(err.message || 'Failed to save festival configuration.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAdvanceClock = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setAdvancingClock(true);
    try {
      const res = await apiRequest('/festival/advance-clock', {
        method: 'POST',
        body: { clock: nextClock },
      });
      setSuccess(`Festival Clock advanced to ${res.festival.clockDisplay}.`);
      await Promise.all([loadSummary(), refreshFestival()]);
    } catch (err) {
      setError(err.message || 'Failed to advance festival clock.');
    } finally {
      setAdvancingClock(false);
    }
  };

  const festival = summary?.festival;
  const userTotals = summary?.userTotals || {
    participant: 0,
    organizer: 0,
    judge: 0,
    admin: 0,
    total: 0,
  };
  const eventTotals = summary?.eventTotals || {
    draft: 0,
    upcoming: 0,
    open: 0,
    closed: 0,
    total: 0,
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p className="subtitle">Festival configuration, PKT clock control, and platform totals.</p>
        </div>
        <ClockBadge festival={festival} />
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {success && (
        <div className="alert alert-success" role="status">
          {success}
        </div>
      )}

      {loading ? (
        <div className="card">Loading administrator dashboard...</div>
      ) : (
        <>
          <div className="grid-2">
            <section className="card">
              <h2>Festival Configuration</h2>
              {festival?.configured && (
                <p className="help-text" style={{ marginTop: '-0.3rem', marginBottom: '0.9rem' }}>
                  Three-day span: <strong>{formatDatesRange(festival.dates)}</strong>
                  {festival.datesLocked && ' · First Date permanently locked after first publication.'}
                </p>
              )}

              <form onSubmit={handleSaveConfig}>
                <div className="form-field">
                  <label htmlFor="admin-festival-title">Festival Title</label>
                  <input
                    id="admin-festival-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="admin-first-date">First Date</label>
                  <input
                    id="admin-first-date"
                    type="date"
                    required
                    value={firstDate}
                    onChange={(e) => setFirstDate(e.target.value)}
                  />
                  {festival?.datesLocked && (
                    <span className="help-text">
                      Locked: festival dates cannot change once any event has been published.
                    </span>
                  )}
                </div>

                {!festival?.configured && (
                  <div className="form-field">
                    <label htmlFor="admin-initial-clock">Initial Festival Clock (PKT)</label>
                    <input
                      id="admin-initial-clock"
                      type="datetime-local"
                      step="60"
                      required
                      value={initialClock}
                      onChange={(e) => setInitialClock(e.target.value)}
                    />
                  </div>
                )}

                <button type="submit" className="btn btn-primary" disabled={savingConfig}>
                  {savingConfig ? 'Saving...' : 'Save'}
                </button>
              </form>
            </section>

            <section className="card">
              <h2>Festival Clock</h2>
              <p className="subtitle" style={{ marginBottom: '0.9rem' }}>
                Stored clock advances only when selecting a strictly later date and time (PKT, 1-minute precision).
              </p>

              {!festival?.configured ? (
                <div className="alert alert-info">
                  Configure Festival Title, First Date, and Initial Festival Clock first.
                </div>
              ) : (
                <form onSubmit={handleAdvanceClock}>
                  <div className="form-field">
                    <label htmlFor="admin-clock-input">Festival Clock (PKT)</label>
                    <input
                      id="admin-clock-input"
                      type="datetime-local"
                      step="60"
                      required
                      value={nextClock}
                      onChange={(e) => setNextClock(e.target.value)}
                    />
                    <span className="help-text">Current stored clock: {festival.clockDisplay}</span>
                  </div>

                  <button type="submit" className="btn btn-amber" disabled={advancingClock}>
                    {advancingClock ? 'Advancing...' : 'Advance Clock'}
                  </button>
                </form>
              )}
            </section>
          </div>

          <section className="card">
            <div className="actions-row" style={{ justifyContent: 'space-between', marginBottom: '0.9rem' }}>
              <h2 style={{ marginBottom: 0 }}>Account Totals by Role</h2>
              <Link className="btn btn-secondary btn-sm" to="/users">
                Manage Users
              </Link>
            </div>
            <div className="grid-4">
              <div className="stat-tile">
                <span className="meta-label">Participants</span>
                <div className="stat-value" data-testid="admin-users-participant">{userTotals.participant}</div>
              </div>
              <div className="stat-tile">
                <span className="meta-label">Organizers</span>
                <div className="stat-value" data-testid="admin-users-organizer">{userTotals.organizer}</div>
              </div>
              <div className="stat-tile">
                <span className="meta-label">Judges</span>
                <div className="stat-value" data-testid="admin-users-judge">{userTotals.judge}</div>
              </div>
              <div className="stat-tile">
                <span className="meta-label">Administrators</span>
                <div className="stat-value" data-testid="admin-users-admin">{userTotals.admin}</div>
              </div>
            </div>
            <p className="subtitle" style={{ marginTop: '0.8rem' }}>
              Total Accounts: <strong>{userTotals.total}</strong>
            </p>
          </section>

          <section className="card">
            <h2>Festival-Wide Event Totals by State</h2>
            <div className="grid-4">
              <div className="stat-tile">
                <span className="meta-label">Draft</span>
                <div className="stat-value" data-testid="admin-events-draft">{eventTotals.draft}</div>
              </div>
              <div className="stat-tile">
                <span className="meta-label">Upcoming</span>
                <div className="stat-value" data-testid="admin-events-upcoming">{eventTotals.upcoming}</div>
              </div>
              <div className="stat-tile">
                <span className="meta-label">Open</span>
                <div className="stat-value" data-testid="admin-events-open">{eventTotals.open}</div>
              </div>
              <div className="stat-tile">
                <span className="meta-label">Closed</span>
                <div className="stat-value" data-testid="admin-events-closed">{eventTotals.closed}</div>
              </div>
            </div>
            <p className="subtitle" style={{ marginTop: '0.8rem' }}>
              Total Festival Events: <strong>{eventTotals.total}</strong>
            </p>
          </section>
        </>
      )}
    </div>
  );
}
