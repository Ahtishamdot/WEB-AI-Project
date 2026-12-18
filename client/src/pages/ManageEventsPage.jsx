<<<<<<< HEAD
import { Search } from 'lucide-react';
=======
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { ClockBadge } from '../components/ClockBadge.jsx';
import { StateBadge } from '../components/StateBadge.jsx';
import { useFestival } from '../context/FestivalContext.jsx';
import { formatFee } from '../utils/formatters.js';

const EMPTY_CREATE_FORM = {
  code: '',
  title: '',
  description: '',
  format: 'Workshop',
  capacity: '15',
  entryFee: '0',
  openingTime: '',
  closingTime: '',
};

export function ManageEventsPage() {
  const { refreshFestival } = useFestival();
  const [data, setData] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [createForm, setCreateForm] = useState(EMPTY_CREATE_FORM);
  const [editingCode, setEditingCode] = useState('');
  const [editForm, setEditForm] = useState(null);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busyAction, setBusyAction] = useState('');

  const loadOwnedEvents = useCallback(async (query) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (query.trim()) qs.set('search', query.trim());
      const res = await apiRequest(`/events/mine?${qs.toString()}`);
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load owned events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOwnedEvents(search);
  }, [search, loadOwnedEvents]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setBusyAction('create');
    try {
      const res = await apiRequest('/events', {
        method: 'POST',
        body: {
          ...createForm,
          capacity: Number(createForm.capacity),
          entryFee: Number(createForm.entryFee),
        },
      });
      setCreateForm(EMPTY_CREATE_FORM);
      setSuccess(`Created draft event ${res.event.code}.`);
      await loadOwnedEvents(search);
    } catch (err) {
      setError(err.message || 'Could not create event.');
    } finally {
      setBusyAction('');
    }
  };

  const startEditing = (ev) => {
    setError('');
    setSuccess('');
    setEditingCode(ev.code);
    setEditForm({
      title: ev.title,
      description: ev.description,
      format: ev.format,
      capacity: String(ev.capacity),
      entryFee: String(ev.entryFee),
      openingTime: ev.openingInput,
      closingTime: ev.closingInput,
      state: ev.state,
      status: ev.status,
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingCode || !editForm) return;
    setError('');
    setSuccess('');
    setBusyAction(`save-${editingCode}`);
    try {
      await apiRequest(`/events/${encodeURIComponent(editingCode)}`, {
        method: 'PUT',
        body: {
          title: editForm.title,
          description: editForm.description,
          format: editForm.format,
          capacity: Number(editForm.capacity),
          entryFee: Number(editForm.entryFee),
          openingTime: editForm.openingTime,
          closingTime: editForm.closingTime,
        },
      });
      setSuccess(`Saved changes to event ${editingCode}.`);
      setEditingCode('');
      setEditForm(null);
      await loadOwnedEvents(search);
    } catch (err) {
      setError(err.message || `Could not save changes to ${editingCode}.`);
    } finally {
      setBusyAction('');
    }
  };

  const handlePublish = async (code) => {
    setError('');
    setSuccess('');
    setBusyAction(`pub-${code}`);
    try {
      await apiRequest(`/events/${encodeURIComponent(code)}/publish`, { method: 'POST' });
      setSuccess(`Published event ${code}.`);
      await Promise.all([loadOwnedEvents(search), refreshFestival()]);
    } catch (err) {
      setError(err.message || `Could not publish ${code}.`);
    } finally {
      setBusyAction('');
    }
  };

  const handleUnpublish = async (code) => {
    setError('');
    setSuccess('');
    setBusyAction(`unpub-${code}`);
    try {
      await apiRequest(`/events/${encodeURIComponent(code)}/unpublish`, { method: 'POST' });
      setSuccess(`Unpublished event ${code}.`);
      await loadOwnedEvents(search);
    } catch (err) {
      setError(err.message || `Could not unpublish ${code}.`);
    } finally {
      setBusyAction('');
    }
  };

  const festival = data?.festival;
  const counts = data?.counts || { draft: 0, upcoming: 0, open: 0, closed: 0, total: 0 };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Manage Events</h1>
          <p className="subtitle">
            Create drafts, edit details, and publish or unpublish owned events under P08 rules.
          </p>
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

      <section className="card">
        <h2>Create Event</h2>
        {festival?.configured && (
          <p className="help-text" style={{ marginTop: '-0.35rem', marginBottom: '1rem' }}>
<<<<<<< HEAD
            Festival starts on <strong>{festival.firstDate}</strong>. All times use Pakistan Time (PKT,
            UTC+05:00). Closing Time must precede 00:00 PKT on {festival.firstDate}. Capacity: 1–22 entries.
            Entry Fee: PKR 0–4,500.
          </p>
        )}

        <form onSubmit={handleCreate} className="form-grid event-form">
=======
            Festival starts on <strong>{festival.firstDate}</strong>. All times use Pakistan Time (PKT, UTC+05:00).
            Closing Time must precede 00:00 PKT on {festival.firstDate}. Capacity: 1–22 entries. Entry Fee: PKR 0–4,500.
          </p>
        )}

        <form onSubmit={handleCreate} className="form-grid">
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
          <div className="form-field">
            <label htmlFor="create-code">Code</label>
            <input
              id="create-code"
              type="text"
              required
              placeholder="e.g. CP701"
              value={createForm.code}
              onChange={(e) => setCreateForm((p) => ({ ...p, code: e.target.value }))}
            />
<<<<<<< HEAD
            <span className="help-text">
              Uppercase English letters and digits only; immutable after creation.
            </span>
=======
            <span className="help-text">Uppercase English letters and digits only; immutable after creation.</span>
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
          </div>

          <div className="form-field">
            <label htmlFor="create-title">Title</label>
            <input
              id="create-title"
              type="text"
              required
              value={createForm.title}
              onChange={(e) => setCreateForm((p) => ({ ...p, title: e.target.value }))}
            />
          </div>

          <div className="form-field full-width">
            <label htmlFor="create-description">Description</label>
            <textarea
              id="create-description"
              rows={2}
              required
              value={createForm.description}
              onChange={(e) => setCreateForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>

          <div className="form-field">
            <label htmlFor="create-format">Format</label>
            <select
              id="create-format"
              value={createForm.format}
              onChange={(e) => setCreateForm((p) => ({ ...p, format: e.target.value }))}
            >
              <option value="Workshop">Workshop</option>
              <option value="Competition">Competition</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="create-capacity">Capacity</label>
            <input
              id="create-capacity"
              type="number"
              min="1"
              max="22"
              step="1"
              required
              value={createForm.capacity}
              onChange={(e) => setCreateForm((p) => ({ ...p, capacity: e.target.value }))}
            />
          </div>

          <div className="form-field">
            <label htmlFor="create-fee">Entry Fee (PKR)</label>
            <input
              id="create-fee"
              type="number"
              min="0"
              max="4500"
              step="1"
              required
              value={createForm.entryFee}
              onChange={(e) => setCreateForm((p) => ({ ...p, entryFee: e.target.value }))}
            />
          </div>

          <div className="form-field">
            <label htmlFor="create-opening">Opening Time (PKT)</label>
            <input
              id="create-opening"
              type="datetime-local"
              step="60"
              required
              value={createForm.openingTime}
              onChange={(e) => setCreateForm((p) => ({ ...p, openingTime: e.target.value }))}
            />
          </div>

          <div className="form-field">
            <label htmlFor="create-closing">Closing Time (PKT)</label>
            <input
              id="create-closing"
              type="datetime-local"
              step="60"
              required
              value={createForm.closingTime}
              onChange={(e) => setCreateForm((p) => ({ ...p, closingTime: e.target.value }))}
            />
          </div>

          <div className="full-width">
            <button type="submit" className="btn btn-primary" disabled={busyAction === 'create'}>
              {busyAction === 'create' ? 'Creating...' : 'Create Event'}
            </button>
          </div>
        </form>
      </section>

      {editingCode && editForm && (
        <section className="card" data-testid={`edit-panel-${editingCode}`}>
          <div className="actions-row" style={{ justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <h2 style={{ marginBottom: 0 }}>Edit Event: {editingCode}</h2>
            <StateBadge state={editForm.state} />
          </div>

          {editForm.status === 'published' && (editForm.state === 'Open' || editForm.state === 'Closed') && (
            <div className="alert alert-info">
              After a published event opens, only Title and Description remain editable.
            </div>
          )}

<<<<<<< HEAD
          <form onSubmit={handleSaveEdit} className="form-grid event-form">
=======
          <form onSubmit={handleSaveEdit} className="form-grid">
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
            <div className="form-field">
              <label htmlFor="edit-code">Code</label>
              <input id="edit-code" type="text" value={editingCode} readOnly />
            </div>

            <div className="form-field">
              <label htmlFor="edit-title">Title</label>
              <input
                id="edit-title"
<<<<<<< HEAD
                autoFocus
=======
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
                type="text"
                required
                value={editForm.title}
                onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>

            <div className="form-field full-width">
              <label htmlFor="edit-description">Description</label>
              <textarea
                id="edit-description"
                rows={2}
                required
                value={editForm.description}
                onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>

            <div className="form-field">
              <label htmlFor="edit-format">Format</label>
              <select
                id="edit-format"
                value={editForm.format}
                onChange={(e) => setEditForm((p) => ({ ...p, format: e.target.value }))}
              >
                <option value="Workshop">Workshop</option>
                <option value="Competition">Competition</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="edit-capacity">Capacity</label>
              <input
                id="edit-capacity"
                type="number"
                min="1"
                max="22"
                step="1"
                required
                value={editForm.capacity}
                onChange={(e) => setEditForm((p) => ({ ...p, capacity: e.target.value }))}
              />
            </div>

            <div className="form-field">
              <label htmlFor="edit-fee">Entry Fee (PKR)</label>
              <input
                id="edit-fee"
                type="number"
                min="0"
                max="4500"
                step="1"
                required
                value={editForm.entryFee}
                onChange={(e) => setEditForm((p) => ({ ...p, entryFee: e.target.value }))}
              />
            </div>

            <div className="form-field">
              <label htmlFor="edit-opening">Opening Time (PKT)</label>
              <input
                id="edit-opening"
                type="datetime-local"
                step="60"
                required
                value={editForm.openingTime}
                onChange={(e) => setEditForm((p) => ({ ...p, openingTime: e.target.value }))}
              />
            </div>

            <div className="form-field">
              <label htmlFor="edit-closing">Closing Time (PKT)</label>
              <input
                id="edit-closing"
                type="datetime-local"
                step="60"
                required
                value={editForm.closingTime}
                onChange={(e) => setEditForm((p) => ({ ...p, closingTime: e.target.value }))}
              />
            </div>

            <div className="full-width actions-row">
<<<<<<< HEAD
              <button type="submit" className="btn btn-primary" disabled={busyAction === `save-${editingCode}`}>
=======
              <button
                type="submit"
                className="btn btn-primary"
                disabled={busyAction === `save-${editingCode}`}
              >
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
                {busyAction === `save-${editingCode}` ? 'Saving...' : 'Save'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setEditingCode('');
                  setEditForm(null);
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="card">
        <div className="actions-row" style={{ justifyContent: 'space-between', marginBottom: '1rem' }}>
          <div>
            <h2 style={{ marginBottom: '0.2rem' }}>Owned Events ({counts.total})</h2>
            <p className="subtitle">
<<<<<<< HEAD
              Draft: {counts.draft} · Upcoming: {counts.upcoming} · Open: {counts.open} · Closed:{' '}
              {counts.closed}
            </p>
          </div>

          <div className="form-field">
            <label htmlFor="manage-search">Search by Title or Code</label>
            <Search aria-hidden="true" size={18} />
=======
              Draft: {counts.draft} · Upcoming: {counts.upcoming} · Open: {counts.open} · Closed: {counts.closed}
            </p>
          </div>

          <div className="form-field" style={{ marginBottom: 0, minWidth: '260px' }}>
            <label htmlFor="manage-search">Search by Title or Code</label>
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
            <input
              id="manage-search"
              type="search"
              placeholder="Search title or code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <p>Loading owned events...</p>
        ) : !data?.events?.length ? (
          <div className="empty-state">No owned events match your search.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Title</th>
                  <th>Format</th>
                  <th>Capacity</th>
                  <th>Entry Fee</th>
                  <th>Opening / Closing (PKT)</th>
                  <th>State</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.events.map((ev) => (
                  <tr key={ev.code} data-testid={`owned-row-${ev.code}`}>
<<<<<<< HEAD
                    <td data-label="Code">
                      <span className="code-chip">{ev.code}</span>
                    </td>
                    <td data-label="Title">
                      <strong>{ev.title}</strong>
                      <div className="help-text">{ev.description}</div>
                    </td>
                    <td data-label="Format">{ev.format}</td>
                    <td data-label="Capacity">{ev.capacity}</td>
                    <td data-label="Entry Fee">{formatFee(ev.entryFee)}</td>
                    <td data-label="Opening / Closing (PKT)">
                      <div>{ev.openingDisplay}</div>
                      <div className="help-text">to {ev.closingDisplay}</div>
                    </td>
                    <td data-label="State">
                      <StateBadge state={ev.state} />
                    </td>
                    <td data-label="Actions">
=======
                    <td>
                      <span className="code-chip">{ev.code}</span>
                    </td>
                    <td>
                      <strong>{ev.title}</strong>
                      <div className="help-text">{ev.description}</div>
                    </td>
                    <td>{ev.format}</td>
                    <td>{ev.capacity}</td>
                    <td>{formatFee(ev.entryFee)}</td>
                    <td>
                      <div>{ev.openingDisplay}</div>
                      <div className="help-text">to {ev.closingDisplay}</div>
                    </td>
                    <td>
                      <StateBadge state={ev.state} />
                    </td>
                    <td>
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
                      <div className="actions-row">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => startEditing(ev)}
                        >
                          Edit
                        </button>
                        {ev.status === 'draft' ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busyAction === `pub-${ev.code}`}
                            onClick={() => handlePublish(ev.code)}
                          >
                            Publish
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={busyAction === `unpub-${ev.code}`}
                            onClick={() => handleUnpublish(ev.code)}
                          >
                            Unpublish
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
