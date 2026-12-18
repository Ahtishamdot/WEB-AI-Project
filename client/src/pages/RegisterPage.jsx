<<<<<<< HEAD
import { ArrowRight, UserRound, Mail, LockKeyhole, Landmark, GraduationCap } from 'lucide-react';
=======
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    university: '',
    academicDivision: 'A',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      navigate('/participant', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
<<<<<<< HEAD
    <div className="access-page">
      <div className="access-art art-trophy" aria-hidden="true">
        <i className="spark" />
        <i className="bubble" />
        <img src="/art/trophy.webp" alt="" />
      </div>
      <section className="access-form">
        <h1>Register</h1>
        <p className="subtitle">Create your festival participant account.</p>
=======
    <div style={{ maxWidth: '540px', margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1>Register</h1>
          <p className="subtitle">Public registration creates participant accounts only.</p>
        </div>
      </div>

      <section className="card">
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="register-name">Name</label>
<<<<<<< HEAD
            <UserRound aria-hidden="true" size={18} />
            <input
              id="register-name"
              placeholder="Full name"
=======
            <input
              id="register-name"
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
              type="text"
              required
              value={form.name}
              onChange={handleChange('name')}
              autoComplete="name"
            />
          </div>
<<<<<<< HEAD
          <div className="form-field">
            <label htmlFor="register-email">Email</label>
            <Mail aria-hidden="true" size={18} />
            <input
              id="register-email"
              placeholder="you@example.com"
=======

          <div className="form-field">
            <label htmlFor="register-email">Email</label>
            <input
              id="register-email"
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
              type="email"
              required
              value={form.email}
              onChange={handleChange('email')}
              autoComplete="email"
            />
          </div>
<<<<<<< HEAD
          <div className="form-field">
            <label htmlFor="register-password">Password</label>
            <LockKeyhole aria-hidden="true" size={18} />
            <input
              id="register-password"
              placeholder="Create a password"
=======

          <div className="form-field">
            <label htmlFor="register-password">Password</label>
            <input
              id="register-password"
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
              type="password"
              required
              value={form.password}
              onChange={handleChange('password')}
              autoComplete="new-password"
            />
          </div>
<<<<<<< HEAD
          <div className="school-fields">
            {' '}
            <div className="form-field">
              <label htmlFor="register-university">University</label>
              <Landmark aria-hidden="true" size={18} />
              <input
                id="register-university"
                placeholder="University name"
                type="text"
                required
                value={form.university}
                onChange={handleChange('university')}
              />
            </div>
            <div className="form-field">
              <label htmlFor="register-division">Academic Division</label>
              <GraduationCap aria-hidden="true" size={18} />
              <select
                id="register-division"
                value={form.academicDivision}
                onChange={handleChange('academicDivision')}
              >
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
              </select>
            </div>
          </div>{' '}
          <div className="access-actions">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Registering...' : 'Register'}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
            <span>
              Already registered? <Link to="/sign-in">Sign In</Link>
            </span>
=======

          <div className="form-field">
            <label htmlFor="register-university">University</label>
            <input
              id="register-university"
              type="text"
              required
              value={form.university}
              onChange={handleChange('university')}
            />
          </div>

          <div className="form-field">
            <label htmlFor="register-division">Academic Division</label>
            <select
              id="register-division"
              value={form.academicDivision}
              onChange={handleChange('academicDivision')}
            >
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="C">C</option>
            </select>
          </div>

          <div className="actions-row" style={{ justifyContent: 'space-between' }}>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Registering...' : 'Register'}
            </button>
            <Link to="/sign-in">Already registered? Sign In</Link>
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
          </div>
        </form>
      </section>
    </div>
  );
}
