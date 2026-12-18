<<<<<<< HEAD
import { UserRound, Mail, LockKeyhole, BadgeCheck, Search } from 'lucide-react';
=======
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { ClockBadge } from '../components/ClockBadge.jsx';
import { useFestival } from '../context/FestivalContext.jsx';

export function UsersPage() {
  const { festival } = useFestival();
  const [users, setUsers] = useState([]);
  const [totals, setTotals] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'organizer',
  });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadUsers = useCallback(async (q, r) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (q.trim()) qs.set('search', q.trim());
      if (r && r !== 'all') qs.set('role', r);
      const data = await apiRequest(`/users?${qs.toString()}`);
      setUsers(data.users || []);
      setTotals(data.totals || null);
    } catch (err) {
      setError(err.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers(search, roleFilter);
  }, [search, roleFilter, loadUsers]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setCreating(true);
    try {
      const res = await apiRequest('/users', {
        method: 'POST',
        body: createForm,
      });
      setSuccess(`Created ${res.user.role} account for ${res.user.email}.`);
      setCreateForm({ name: '', email: '', password: '', role: 'organizer' });
      await loadUsers(search, roleFilter);
    } catch (err) {
      setError(err.message || 'Failed to create user.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Users</h1>
<<<<<<< HEAD
          <p className="subtitle">
            Create organizer and judge accounts, search by name or email, and filter by role.
          </p>
=======
          <p className="subtitle">Create organizer and judge accounts, search by name or email, and filter by role.</p>
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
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
        <h2>Create Organizer or Judge Account</h2>
        <form onSubmit={handleCreateUser} className="form-grid">
          <div className="form-field">
            <label htmlFor="user-create-name">Name</label>
<<<<<<< HEAD
            <UserRound aria-hidden="true" size={18} />
=======
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
            <input
              id="user-create-name"
              type="text"
              required
              value={createForm.name}
              onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
            />
          </div>

          <div className="form-field">
            <label htmlFor="user-create-email">Email</label>
<<<<<<< HEAD
            <Mail aria-hidden="true" size={18} />
=======
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
            <input
              id="user-create-email"
              type="email"
              required
              value={createForm.email}
              onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
            />
          </div>

          <div className="form-field">
            <label htmlFor="user-create-password">Password</label>
<<<<<<< HEAD
            <LockKeyhole aria-hidden="true" size={18} />
=======
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
            <input
              id="user-create-password"
              type="password"
              required
              value={createForm.password}
              onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))}
            />
          </div>

          <div className="form-field">
            <label htmlFor="user-create-role">Role</label>
<<<<<<< HEAD
            <BadgeCheck aria-hidden="true" size={18} />
=======
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
            <select
              id="user-create-role"
              value={createForm.role}
              onChange={(e) => setCreateForm((p) => ({ ...p, role: e.target.value }))}
            >
              <option value="organizer">Organizer</option>
              <option value="judge">Judge</option>
            </select>
          </div>

          <div className="full-width">
            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <div className="actions-row" style={{ justifyContent: 'space-between', marginBottom: '1rem' }}>
          <div>
            <h2 style={{ marginBottom: '0.2rem' }}>Accounts ({users.length})</h2>
            {totals && (
              <p className="subtitle">
<<<<<<< HEAD
                Participant: {totals.participant} · Organizer: {totals.organizer} · Judge: {totals.judge} ·
                Admin: {totals.admin}
=======
                Participant: {totals.participant} · Organizer: {totals.organizer} · Judge: {totals.judge} · Admin:{' '}
                {totals.admin}
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
              </p>
            )}
          </div>

          <div className="actions-row">
<<<<<<< HEAD
            <div className="form-field">
              <label htmlFor="users-search">Search by Name or Email</label>
              <Search aria-hidden="true" size={18} />
=======
            <div className="form-field" style={{ marginBottom: 0, minWidth: '220px' }}>
              <label htmlFor="users-search">Search by Name or Email</label>
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
              <input
                id="users-search"
                type="search"
                placeholder="Name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

<<<<<<< HEAD
            <div className="form-field">
              <label htmlFor="users-role-filter">Role</label>
              <select id="users-role-filter" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
=======
            <div className="form-field" style={{ marginBottom: 0, minWidth: '160px' }}>
              <label htmlFor="users-role-filter">Role</label>
              <select
                id="users-role-filter"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
                <option value="all">All</option>
                <option value="participant">Participant</option>
                <option value="organizer">Organizer</option>
                <option value="judge">Judge</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <p>Loading users...</p>
        ) : users.length === 0 ? (
          <div className="empty-state">No users match your search and role filter.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Participant Details</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
<<<<<<< HEAD
                    <td data-label="Name">
                      <strong>{u.name}</strong>
                    </td>
                    <td data-label="Email">{u.email}</td>
                    <td data-label="Role" style={{ textTransform: 'capitalize' }}>
                      {u.role}
                    </td>
                    <td data-label="Participant Details">
                      {u.role === 'participant' ? `${u.university} · Division ${u.academicDivision}` : '—'}
=======
                    <td>
                      <strong>{u.name}</strong>
                    </td>
                    <td>{u.email}</td>
                    <td style={{ textTransform: 'capitalize' }}>{u.role}</td>
                    <td>
                      {u.role === 'participant'
                        ? `${u.university} · Division ${u.academicDivision}`
                        : '—'}
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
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
