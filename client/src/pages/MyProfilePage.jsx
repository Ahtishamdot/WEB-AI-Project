<<<<<<< HEAD
import { UserRound, Landmark, Mail, GraduationCap, BadgeCheck } from 'lucide-react';
=======
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { ClockBadge } from '../components/ClockBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useFestival } from '../context/FestivalContext.jsx';

export function MyProfilePage() {
  const { user, setUser } = useAuth();
  const { festival } = useFestival();

  const [name, setName] = useState(user?.name || '');
  const [university, setUniversity] = useState(user?.university || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setUniversity(user.university || '');
    }
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const data = await apiRequest('/users/me', {
        method: 'PATCH',
        body: { name, university },
      });
      setUser(data.user);
      setSuccess('Profile details updated.');
    } catch (err) {
      setError(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (user?.role === 'judge') {
    return (
<<<<<<< HEAD
      <div className="profile">
=======
      <div style={{ maxWidth: '640px', margin: '0 auto' }}>
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
        <div className="page-header">
          <div>
            <h1>My Profile</h1>
            <p className="subtitle">Account identity for judge access.</p>
          </div>
          <ClockBadge festival={festival} />
        </div>

        <section className="card">
          <h2>Account Identity</h2>
          <div className="alert alert-info">
<<<<<<< HEAD
            Signed in as Judge. Judge accounts have read-only public catalog access and no organizer or
            administrator privileges.
=======
            Signed in as Judge. Judge accounts have read-only public catalog access and no organizer or administrator privileges.
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
          </div>

          <div className="grid-3">
            <div className="stat-tile">
              <span className="meta-label">Name</span>
              <strong>{user.name}</strong>
            </div>
            <div className="stat-tile">
              <span className="meta-label">Email</span>
              <strong>{user.email}</strong>
            </div>
            <div className="stat-tile">
              <span className="meta-label">Role</span>
              <strong style={{ textTransform: 'capitalize' }}>{user.role}</strong>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
<<<<<<< HEAD
    <div className="profile">
=======
    <div style={{ maxWidth: '640px', margin: '0 auto' }}>
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
      <div className="page-header">
        <div>
          <h1>My Profile</h1>
          <p className="subtitle">View personal details. Only Name and University may be changed.</p>
        </div>
        <ClockBadge festival={festival} />
      </div>

      <section className="card">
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

        <form onSubmit={handleSave}>
          <div className="form-field">
            <label htmlFor="profile-name">Name</label>
<<<<<<< HEAD
            <UserRound aria-hidden="true" size={18} />
=======
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
            <input
              id="profile-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="profile-university">University</label>
<<<<<<< HEAD
            <Landmark aria-hidden="true" size={18} />
=======
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
            <input
              id="profile-university"
              type="text"
              required
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
            />
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="profile-email">Email</label>
<<<<<<< HEAD
              <Mail aria-hidden="true" size={18} />
=======
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
              <input id="profile-email" type="email" value={user?.email || ''} readOnly />
            </div>

            <div className="form-field">
              <label htmlFor="profile-division">Academic Division</label>
<<<<<<< HEAD
              <GraduationCap aria-hidden="true" size={18} />
              <input id="profile-division" type="text" value={user?.academicDivision || ''} readOnly />
=======
              <input
                id="profile-division"
                type="text"
                value={user?.academicDivision || ''}
                readOnly
              />
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="profile-role">Role</label>
<<<<<<< HEAD
            <BadgeCheck aria-hidden="true" size={18} />
=======
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
            <input id="profile-role" type="text" value={user?.role || ''} readOnly />
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </button>
        </form>
      </section>
    </div>
  );
}
