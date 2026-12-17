import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function ProtectedRoute({ allowedRoles, title, children }) {
  const { user, authLoading } = useAuth();

  if (authLoading) {
    return (
      <section className="card">
        <h1>{title}</h1>
        <p className="subtitle">Verifying session...</p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="card">
        <h1>{title}</h1>
        <div className="alert alert-error" role="alert">
          Authentication required. Please sign in to access this view.
        </div>
        <div className="actions-row">
          <Link className="btn btn-primary" to="/sign-in">
            Sign In
          </Link>
          <Link className="btn btn-secondary" to="/">
            Home
          </Link>
        </div>
      </section>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <section className="card">
        <h1>{title}</h1>
        <div className="alert alert-error" role="alert">
          Access denied: your account role ({user.role}) does not have permission to view this page.
        </div>
        <div className="actions-row">
          <Link className="btn btn-secondary" to="/">
            Home
          </Link>
          <Link className="btn btn-secondary" to="/events">
            Events
          </Link>
        </div>
      </section>
    );
  }

  return children;
}
