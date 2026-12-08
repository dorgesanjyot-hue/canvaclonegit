import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import Logo from '../components/Logo';
import { loginUser } from '../utils/storage';

export default function LoginPage({ onAuthSuccess }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    const res = loginUser({ email, password });
    if (!res.ok) {
      setError(res.error);
      return;
    }

    onAuthSuccess(res.user);
    navigate('/dashboard');
  };

  const handleDemoLogin = () => {
    const res = loginUser({
      email: 'demo@canvaclone.com',
      password: 'password123',
    });
    if (res.ok) {
      onAuthSuccess(res.user);
      navigate('/dashboard');
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-left">
          <Link to="/" style={{ display: 'inline-block', marginBottom: 24 }}>
            <Logo size={36} />
          </Link>

          <h1>Welcome back</h1>
          <p className="auth-subtitle">Log in to access your saved designs and templates.</p>

          {error && <div className="auth-error">{error}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <label className="field-label">
              Email address
              <div className="input-wrap">
                <Mail size={16} className="input-icon" />
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </label>

            <label className="field-label">
              Password
              <div className="input-wrap">
                <Lock size={16} className="input-icon" />
                <input
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </label>

            <button type="submit" className="btn btn-brand btn-full">
              Log in <ArrowRight size={16} />
            </button>
          </form>

          <div className="auth-divider">
            <span>or</span>
          </div>

          <button type="button" className="btn btn-outline-dark btn-full" onClick={handleDemoLogin}>
            Quick Demo Login (demo@canvaclone.com)
          </button>

          <p className="auth-switch">
            Don&apos;t have an account? <Link to="/signup">Sign up free</Link>
          </p>
        </div>

        <div className="auth-right">
          <div className="auth-art">
            <span className="auth-art-pill">CanvaClone Studio</span>
            <h2>Design anything, anywhere.</h2>
            <p>
              Pick up right where you left off. Manage your marketing banners, posters, and social
              posts from one clean dashboard.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
