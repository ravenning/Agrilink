import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      navigate(user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Quick-fill demo credentials
  const demoLogins = [
    { label: '👨‍🌾 Farmer', email: 'ibrahim@agrilink.ng', password: 'Farmer1234' },
    { label: '🏡 Landowner', email: 'emeka@agrilink.ng', password: 'Farmer1234' },
    { label: '⚙️ Admin', email: 'admin@agrilink.ng', password: 'Admin1234' },
  ];

  return (
    <div className="auth-page">
      <div className="auth-page__left">
        <div className="auth-page__logo">🌿 AgriLink</div>
        <div className="auth-page__tagline">"Where fertile land meets the hands that cultivate it."</div>
        <div className="auth-page__features">
          <div className="auth-feature">
            <span className="auth-feature__icon">🌍</span>
            <div className="auth-feature__text">
              <strong>Land Discovery</strong>
              <span>Browse GPS-verified farmland across Nigeria</span>
            </div>
          </div>
          <div className="auth-feature">
            <span className="auth-feature__icon">📋</span>
            <div className="auth-feature__text">
              <strong>Digital Contracts</strong>
              <span>Request, sign and manage land agreements</span>
            </div>
          </div>
          <div className="auth-feature">
            <span className="auth-feature__icon">📡</span>
            <div className="auth-feature__text">
              <strong>Live GPS Tracking</strong>
              <span>Real-time land location and boundary mapping</span>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-page__right">
        <div className="auth-form">
          <h1 className="auth-form__title">Welcome back</h1>
          <p className="auth-form__sub">Sign in to your AgriLink account</p>

          {/* Demo quick login */}
          <div style={{ display: 'flex', gap: 6, marginBottom: '1.5rem' }}>
            {demoLogins.map(d => (
              <button
                key={d.email}
                className="btn btn--outline btn--sm"
                onClick={() => setForm({ email: d.email, password: d.password })}
                type="button"
              >
                {d.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit}>
            {error && (
              <div style={{ background: '#faece7', border: '1px solid #f5c4b3', borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: '#993c1d', fontSize: 13 }}>
                ⚠️ {error}
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className="form-input"
                placeholder="you@example.com"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Enter your password"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                required
              />
            </div>
            <button type="submit" className="btn btn--primary btn--full btn--lg" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In →'}
            </button>
          </form>

          <div className="auth-form__link">
            Don't have an account? <Link to="/register">Create one →</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
