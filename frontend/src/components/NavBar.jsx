import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  return (
    <header className="navbar-wrapper">
      <nav className="navbar">
        <div className="navbar-brand">
          <Link to={token ? '/book' : '/'} className="brand-link">
            <span className="brand-cross" aria-hidden="true">+</span>
            <span className="brand-text">
              MediSlot
              <small className="brand-tagline">Multi-Speciality Clinic</small>
            </span>
          </Link>
        </div>

        <div className="navbar-links">
          {!token ? (
            <Link to="/" className={isActive('/')}>
              Portal Login
            </Link>
          ) : (
            <>
              <Link to="/book" className={isActive('/book')}>
                Book Appointment
              </Link>
              <Link to="/my-appointments" className={isActive('/my-appointments')}>
                My Appointments
              </Link>
              {role === 'doctor' && (
                <Link to="/doctor" className={isActive('/doctor')}>
                  Doctor Panel
                </Link>
              )}
            </>
          )}
        </div>

        <div className="navbar-actions">
          {token ? (
            <div className="navbar-user">
              <div className="user-pill">
                <span className="user-name">{user?.name}</span>
                <span className="user-role">{role}</span>
              </div>
              <button type="button" onClick={handleLogout} className="btn btn-nav-logout">
                Sign Out
              </button>
            </div>
          ) : (
            <span className="nav-status-note">09:00 – 12:30 · Open</span>
          )}
        </div>
      </nav>
    </header>
  );
}
