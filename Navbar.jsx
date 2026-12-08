import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, LayoutDashboard } from 'lucide-react';
import Logo from './Logo';

export default function Navbar({ user, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogoutClick = () => {
    onLogout();
    navigate('/');
  };

  const scrollToSection = (sectionId) => {
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="site-nav">
      <div className="site-nav-left">
        <Link to="/" aria-label="CanvaClone Home">
          <Logo size={34} />
        </Link>

        <nav className="site-links">
          <Link to="/" className="site-link">
            Home
          </Link>
          <button
            type="button"
            className="site-link site-link-btn"
            onClick={() => scrollToSection('templates')}
          >
            Templates
          </button>
          <button
            type="button"
            className="site-link site-link-btn"
            onClick={() => scrollToSection('features')}
          >
            Features
          </button>
          {user && (
            <Link to="/dashboard" className="site-link">
              My Projects
            </Link>
          )}
        </nav>
      </div>

      <div className="site-nav-right">
        {user ? (
          <>
            <Link to="/dashboard" className="btn btn-outline-dark">
              <LayoutDashboard size={15} /> Dashboard
            </Link>
            <div className="user-pill" title={user.email}>
              <span className="user-avatar">{user.name.charAt(0).toUpperCase()}</span>
              <span>{user.name}</span>
            </div>
            <button className="btn btn-light-danger" onClick={handleLogoutClick}>
              <LogOut size={15} /> Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="btn btn-outline-dark">
              Log in
            </Link>
            <Link to="/signup" className="btn btn-brand">
              Sign up
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
