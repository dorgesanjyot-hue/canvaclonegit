import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, ArrowRight } from 'lucide-react';
import Logo from '../components/Logo';
import { registerUser } from '../utils/storage';

export default function SignupPage({ onAuthSuccess }) {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    const res = registerUser({ name, email, password });
    if (!res.ok) {
      setError(res.error);
      return;
    }

    onAuthSuccess(res.user);
    navigate('/dashboard');
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-left">
          <Link to="/" style={{ display: 'inline-block', marginBottom: 24 }}>
            <Logo size={36} />
          </Link>

          <h1>Create your account</h1>
          <p className="auth-subtitle">Start designing posters, banners, and social posts for free.</p>

          {error && <div className="auth-error">{error}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <label className="field-label">
              Full name
              <div className="input-wrap">
                <User size={16} className="input-icon" />
                <input
                  type="text"
                  placeholder="Sanskruti Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </label>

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
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </label>

            <label className="field-label">
              Confirm password
              <div className="input-wrap">
                <Lock size={16} className="input-icon" />
                <input
                  type="password"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </label>

            <button type="submit" className="btn btn-brand btn-full">
              Create free account <ArrowRight size={16} />
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </div>

        <div className="auth-right signup-gradient">
          <div className="auth-art">
            <span className="auth-art-pill">Free Forever Plan</span>
            <h2>Bring your ideas to life.</h2>
            <p>
              Save unlimited designs in your personal dashboard, customize starter templates, and
              export crisp PNGs anytime.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
