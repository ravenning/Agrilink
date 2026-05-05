// LandDetailPage.jsx
import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { landsAPI, contractsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export function LandDetailPage() {
  const { id } = useParams();
  const { user, isFarmer } = useAuth();
  const navigate = useNavigate();
  const [land, setLand] = useState(null);
  const [nearbyLands, setNearbyLands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [requestForm, setRequestForm] = useState({ startDate: '', endDate: '', paymentTerms: 'full_upfront', intendedCrop: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    landsAPI.getById(id)
      .then(r => { setLand(r.data.land); setNearbyLands(r.data.nearbyLands); })
      .catch(() => navigate('/lands'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await contractsAPI.create({ landId: id, ...requestForm });
      toast.success('Contract request sent! The landowner will review it.');
      setShowRequestModal(false);
      navigate('/contracts');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="spinner" />;
  if (!land) return null;

  return (
    <div>
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/lands" style={{ color: 'var(--muted)', fontSize: 13 }}>← Back to Lands</Link>
      </div>
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div>
          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <div style={{ height: 200, background: 'linear-gradient(135deg, #c8e6a0, #5a8f2a)', borderRadius: 10, marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48 }}>🌾</div>
            <h2 style={{ marginBottom: 4 }}>{land.title}</h2>
            <div style={{ color: 'var(--muted)', fontSize: 13, marginBottom: '1rem' }}>📍 {land.location?.address}, {land.location?.state}</div>
            <p style={{ fontSize: 14, color: 'var(--muted)', lineHeight: 1.6 }}>{land.description}</p>
          </div>
          <div className="card">
            <h3 style={{ marginBottom: '1rem' }}>Land Details</h3>
            {[
              ['Size', `${land.sizeHectares} hectares`],
              ['Soil Type', land.soilType],
              ['Terrain', land.terrain],
              ['Annual Price', `₦${land.pricePerYear?.toLocaleString()}`],
              ['Negotiable', land.isNegotiable ? 'Yes' : 'No'],
              ['GPS Coordinates', `${land.location?.coordinates?.[1]?.toFixed(4)}, ${land.location?.coordinates?.[0]?.toFixed(4)}`],
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                <span style={{ color: 'var(--muted)' }}>{k}</span>
                <span style={{ fontWeight: 500 }}>{v}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>Request This Land</h3>
            <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--green-600)', marginBottom: 4 }}>₦{land.pricePerYear?.toLocaleString()}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: '1rem' }}>per year</div>
            <span className={`badge badge--${land.status}`} style={{ marginBottom: '1rem', display: 'inline-block' }}>{land.status}</span>
            {isFarmer && land.status === 'available' && (
              <button className="btn btn--primary btn--full" style={{ marginTop: '0.5rem' }} onClick={() => setShowRequestModal(true)}>
                📋 Request Contract
              </button>
            )}
            <div style={{ marginTop: '1rem', padding: '12px', background: 'var(--gray-50)', borderRadius: 8, fontSize: 12 }}>
              <strong>Landowner:</strong> {land.ownerId?.name}<br />
              <strong>Contact:</strong> {land.ownerId?.phone || 'Contact via app'}
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: '0.75rem' }}>Water Access</h3>
            {[
              ['💧 Irrigation', land.waterAccess?.hasIrrigation],
              ['🌊 River/Stream', land.waterAccess?.hasRiver],
              ['⛏️ Borehole', land.waterAccess?.hasBorehole],
              ['🌧️ Rainwater', land.waterAccess?.hasRainwater],
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '6px 0' }}>
                <span>{k}</span>
                <span>{v ? '✅' : '❌'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showRequestModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowRequestModal(false)}>
          <div className="modal">
            <h2 className="modal__title">Request Land Contract</h2>
            <form onSubmit={handleRequest}>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input type="date" className="form-input" value={requestForm.startDate} onChange={e => setRequestForm(f => ({...f, startDate: e.target.value}))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input type="date" className="form-input" value={requestForm.endDate} onChange={e => setRequestForm(f => ({...f, endDate: e.target.value}))} required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Intended Crop</label>
                <input className="form-input" placeholder="e.g. Maize, Rice, Cassava" value={requestForm.intendedCrop} onChange={e => setRequestForm(f => ({...f, intendedCrop: e.target.value}))} />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Terms</label>
                <select className="form-select" value={requestForm.paymentTerms} onChange={e => setRequestForm(f => ({...f, paymentTerms: e.target.value}))}>
                  <option value="full_upfront">Full Upfront</option>
                  <option value="half_upfront">50% Upfront</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
              <div className="modal__footer">
                <button type="button" className="btn btn--outline" onClick={() => setShowRequestModal(false)}>Cancel</button>
                <button type="submit" className="btn btn--primary" disabled={submitting}>{submitting ? 'Sending...' : 'Send Request'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default LandDetailPage;
