import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)', fontFamily: 'DM Sans, sans-serif', textAlign: 'center', padding: '2rem'
    }}>
      <div style={{ fontSize: 72, marginBottom: '1rem' }}>🌾</div>
      <h1 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 48, color: '#1a2e14', marginBottom: '0.5rem' }}>404</h1>
      <p style={{ fontSize: 18, color: 'var(--muted)', marginBottom: '2rem' }}>
        This field hasn't been cultivated yet.
      </p>
      <Link to="/dashboard" className="btn btn--primary btn--lg">← Back to Dashboard</Link>
    </div>
  );
}
