import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NIGERIAN_STATES = ['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara'];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'farmer',
    phone: '', state: '', farmingExperience: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = {
        name: form.name, email: form.email, password: form.password,
        role: form.role, phone: form.phone,
        location: { state: form.state },
        ...(form.role === 'farmer' && form.farmingExperience
          ? { farmingExperience: parseInt(form.farmingExperience) }
          : {})
      };
      await register(payload);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-page__left">
        <div className="auth-page__logo">🌿 AgriLink</div>
        <div className="auth-page__tagline">"Empowering Nigerian agriculture through technology."</div>
        <div className="auth-page__features">
          <div className="auth-feature">
            <span className="auth-feature__icon">👨‍🌾</span>
            <div className="auth-feature__text">
              <strong>For Farmers</strong>
              <span>Find and lease quality farmland near you</span>
            </div>
          </div>
          <div className="auth-feature">
            <span className="auth-feature__icon">🏡</span>
            <div className="auth-feature__text">
              <strong>For Landowners</strong>
              <span>List your land and connect with trusted farmers</span>
            </div>
          </div>
          <div className="auth-feature">
            <span className="auth-feature__icon">🔒</span>
            <div className="auth-feature__text">
              <strong>Secure & Transparent</strong>
              <span>Digital contracts with full audit trail</span>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-page__right">
        <div className="auth-form">
          <h1 className="auth-form__title">Create account</h1>
          <p className="auth-form__sub">Join the AgriLink marketplace today</p>

          {/* Role selector */}
          <div style={{ display: 'flex', gap: 8, marginBottom: '1.5rem' }}>
            {['farmer', 'landowner'].map(role => (
              <button
                key={role}
                type="button"
                onClick={() => setForm(f => ({ ...f, role }))}
                className="btn btn--outline"
                style={{
                  flex: 1,
                  justifyContent: 'center',
                  background: form.role === role ? '#1a2e14' : 'transparent',
                  color: form.role === role ? '#a8d666' : 'var(--text)',
                  borderColor: form.role === role ? '#1a2e14' : 'var(--border)',
                }}
              >
                {role === 'farmer' ? '👨‍🌾 I\'m a Farmer' : '🏡 I\'m a Landowner'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit}>
            {error && (
              <div style={{ background: '#faece7', border: '1px solid #f5c4b3', borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: '#993c1d', fontSize: 13 }}>
                ⚠️ {error}
              </div>
            )}

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" placeholder="e.g. Ibrahim Musa" value={form.name} onChange={set('name')} required />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input className="form-input" placeholder="e.g. 08012345678" value={form.phone} onChange={set('phone')} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" className="form-input" placeholder="you@example.com" value={form.email} onChange={set('email')} required />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input type="password" className="form-input" placeholder="At least 6 characters" value={form.password} onChange={set('password')} required minLength={6} />
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">State</label>
                <select className="form-select" value={form.state} onChange={set('state')}>
                  <option value="">Select state</option>
                  {NIGERIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              {form.role === 'farmer' && (
                <div className="form-group">
                  <label className="form-label">Years of Experience</label>
                  <input type="number" className="form-input" placeholder="e.g. 5" min="0" max="50" value={form.farmingExperience} onChange={set('farmingExperience')} />
                </div>
              )}
            </div>

            <button type="submit" className="btn btn--primary btn--full btn--lg" disabled={loading}>
              {loading ? 'Creating account...' : 'Create Account →'}
            </button>
          </form>

          <div className="auth-form__link">
            Already have an account? <Link to="/login">Sign in →</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
