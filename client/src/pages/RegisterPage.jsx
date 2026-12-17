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
    <div style={{ maxWidth: '540px', margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <h1>Register</h1>
          <p className="subtitle">Public registration creates participant accounts only.</p>
        </div>
      </div>

      <section className="card">
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="register-name">Name</label>
            <input
              id="register-name"
              type="text"
              required
              value={form.name}
              onChange={handleChange('name')}
              autoComplete="name"
            />
          </div>

          <div className="form-field">
            <label htmlFor="register-email">Email</label>
            <input
              id="register-email"
              type="email"
              required
              value={form.email}
              onChange={handleChange('email')}
              autoComplete="email"
            />
          </div>

          <div className="form-field">
            <label htmlFor="register-password">Password</label>
            <input
              id="register-password"
              type="password"
              required
              value={form.password}
              onChange={handleChange('password')}
              autoComplete="new-password"
            />
          </div>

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
          </div>
        </form>
      </section>
    </div>
  );
}
