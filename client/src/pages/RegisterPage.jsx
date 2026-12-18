import { ArrowRight, UserRound, Mail, LockKeyhole, Landmark, GraduationCap } from 'lucide-react';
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
    <div className="access-page">
      <div className="access-art art-trophy" aria-hidden="true">
        <i className="spark" />
        <i className="bubble" />
        <img src="/art/trophy.webp" alt="" />
      </div>
      <section className="access-form">
        <h1>Register</h1>
        <p className="subtitle">Create your festival participant account.</p>
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="register-name">Name</label>
            <UserRound aria-hidden="true" size={18} />
            <input
              id="register-name"
              placeholder="Full name"
              type="text"
              required
              value={form.name}
              onChange={handleChange('name')}
              autoComplete="name"
            />
          </div>
          <div className="form-field">
            <label htmlFor="register-email">Email</label>
            <Mail aria-hidden="true" size={18} />
            <input
              id="register-email"
              placeholder="you@example.com"
              type="email"
              required
              value={form.email}
              onChange={handleChange('email')}
              autoComplete="email"
            />
          </div>
          <div className="form-field">
            <label htmlFor="register-password">Password</label>
            <LockKeyhole aria-hidden="true" size={18} />
            <input
              id="register-password"
              placeholder="Create a password"
              type="password"
              required
              value={form.password}
              onChange={handleChange('password')}
              autoComplete="new-password"
            />
          </div>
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
          </div>
        </form>
      </section>
    </div>
  );
}
