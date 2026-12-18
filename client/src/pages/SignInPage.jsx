import { ArrowRight, Mail, LockKeyhole } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getRoleLandingPath, useAuth } from '../context/AuthContext.jsx';

export function SignInPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const signedInUser = await signIn({ email, password });
      navigate(getRoleLandingPath(signedInUser.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="access-page">
      <div className="access-art art-robot" aria-hidden="true">
        <i className="spark" />
        <i className="bubble" />
        <img src="/art/robot.webp" alt="" />
      </div>
      <section className="access-form">
        <h1>Sign In</h1>
        <p className="subtitle">Sign in to your festival account.</p>
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="signin-email">Email</label>
            <Mail aria-hidden="true" size={18} />
            <input
              id="signin-email"
              placeholder="you@example.com"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>

          <div className="form-field">
            <label htmlFor="signin-password">Password</label>
            <LockKeyhole aria-hidden="true" size={18} />
            <input
              id="signin-password"
              placeholder="Enter your password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>

          <div className="access-actions">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Signing In...' : 'Sign In'}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
            <span>
              Need a participant account? <Link to="/register">Register</Link>
            </span>
          </div>
        </form>
      </section>
    </div>
  );
}
