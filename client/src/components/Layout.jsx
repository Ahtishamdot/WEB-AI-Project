import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useFestival } from '../context/FestivalContext.jsx';

export function Layout({ children }) {
  const { user, signOut } = useAuth();
  const { festival, refreshFestival } = useFestival();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    refreshFestival().catch(() => {});
  }, [location.pathname, refreshFestival]);

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
    navigate('/sign-in', { replace: true });
  };

  const closeMenu = () => setMenuOpen(false);

  const navClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link');

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand" onClick={closeMenu}>
            <span className="brand-pill">P08</span>
            <span className="brand-title">
              {festival?.configured ? festival.title : 'University Technology Festival'}
            </span>
          </Link>

          <button
            type="button"
            className="nav-toggle"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
            <span>Menu</span>
          </button>

          <nav className={`nav-menu ${menuOpen ? 'open' : ''}`} aria-label="Primary navigation">
            <NavLink to="/" end className={navClass} onClick={closeMenu}>
              Home
            </NavLink>
            <NavLink to="/events" className={navClass} onClick={closeMenu}>
              Events
            </NavLink>

            {!user && (
              <>
                <NavLink to="/register" className={navClass} onClick={closeMenu}>
                  Register
                </NavLink>
                <NavLink to="/sign-in" className={navClass} onClick={closeMenu}>
                  Sign In
                </NavLink>
              </>
            )}

            {user?.role === 'participant' && (
              <>
                <NavLink to="/participant" className={navClass} onClick={closeMenu}>
                  Participant Dashboard
                </NavLink>
                <NavLink to="/profile" className={navClass} onClick={closeMenu}>
                  My Profile
                </NavLink>
              </>
            )}

            {user?.role === 'organizer' && (
              <>
                <NavLink to="/organizer" className={navClass} onClick={closeMenu}>
                  Organizer Dashboard
                </NavLink>
                <NavLink to="/manage-events" className={navClass} onClick={closeMenu}>
                  Manage Events
                </NavLink>
              </>
            )}

            {user?.role === 'admin' && (
              <>
                <NavLink to="/admin" className={navClass} onClick={closeMenu}>
                  Admin Dashboard
                </NavLink>
                <NavLink to="/users" className={navClass} onClick={closeMenu}>
                  Users
                </NavLink>
              </>
            )}

            {user?.role === 'judge' && (
              <NavLink to="/profile" className={navClass} onClick={closeMenu}>
                My Profile
              </NavLink>
            )}

            {user && (
              <>
                <span className="nav-user-tag">
                  {user.name} ({user.role})
                </span>
                <button type="button" className="btn-signout" onClick={handleSignOut}>
                  Sign Out
                </button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="main-content">{children}</main>

      <footer className="footer">
        University Technology Festival · Profile P08 · Pakistan Time (PKT, UTC+05:00)
      </footer>
    </div>
  );
}
