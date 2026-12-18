import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
<<<<<<< HEAD
import { ClockBadge } from './ClockBadge.jsx';
import { ArrowUpRight, Menu, LogOut, X } from 'lucide-react';
=======
import { Menu, X } from 'lucide-react';
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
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
<<<<<<< HEAD
          <Link
            to="/"
            className="brand"
            onClick={closeMenu}
            title={festival?.title || 'University Technology Festival'}
          >
            <img src="/mark.svg" alt="" width="40" height="40" />
            <span>
              Tech<span>Fest</span>
            </span>
          </Link>
          {['/', '/sign-in', '/register'].includes(location.pathname) && <ClockBadge festival={festival} />}
=======
          <Link to="/" className="brand" onClick={closeMenu}>
            <span className="brand-pill">P08</span>
            <span className="brand-title">
              {festival?.configured ? festival.title : 'University Technology Festival'}
            </span>
          </Link>

>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
          <button
            type="button"
            className="nav-toggle"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
<<<<<<< HEAD
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
=======
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
            <span>Menu</span>
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
          </button>

          <nav className={`nav-menu ${menuOpen ? 'open' : ''}`} aria-label="Primary navigation">
            <NavLink to="/" end className={navClass} onClick={closeMenu}>
              Home
            </NavLink>
            <NavLink to="/events" className={navClass} onClick={closeMenu}>
              Events
            </NavLink>

<<<<<<< HEAD
=======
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

>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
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

<<<<<<< HEAD
            {!user && (
              <div className="nav-actions">
                <NavLink to="/sign-in" className={navClass} onClick={closeMenu}>
                  Sign In
                </NavLink>
                <NavLink to="/register" className="btn btn-primary" onClick={closeMenu}>
                  Register <ArrowUpRight size={17} aria-hidden="true" />
                </NavLink>
              </div>
            )}

            {user && (
              <div className="nav-actions">
                <span className="nav-user-tag" title={user.name}>
                  <strong>{user.name}</strong>
                  <small>{user.role}</small>
                </span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleSignOut}>
                  <LogOut size={16} aria-hidden="true" /> Sign Out
                </button>
              </div>
=======
            {user && (
              <>
                <span className="nav-user-tag">
                  {user.name} ({user.role})
                </span>
                <button type="button" className="btn-signout" onClick={handleSignOut}>
                  Sign Out
                </button>
              </>
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
            )}
          </nav>
        </div>
      </header>

      <main className="main-content">{children}</main>

      <footer className="footer">
<<<<<<< HEAD
        <div className="footer-inner">
          <span>
            <img src="/mark.svg" alt="" width="24" height="24" />
            {festival?.title || 'University Technology Festival'}
          </span>
          <span>Profile P08 · Pakistan Time (PKT, UTC+05:00)</span>
        </div>
=======
        University Technology Festival · Profile P08 · Pakistan Time (PKT, UTC+05:00)
>>>>>>> 553d59f9372d47665b82647d51b392d562c843ac
      </footer>
    </div>
  );
}
