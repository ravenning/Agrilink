import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { landsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const SOIL_TYPES = ['Loamy', 'Sandy Loam', 'Clay', 'Alluvial', 'Red Earth', 'Sandy'];

const LandCard = ({ land }) => (
  <Link to={`/lands/${land._id}`} style={{ textDecoration: 'none' }}>
    <div className="land-card">
      <div className="land-card__thumb">
        {land.images?.[0]
          ? <img src={land.images[0]} alt={land.title} />
          : (
            <div style={{
              width: '100%', height: '100%',
              background: `linear-gradient(135deg, #c8e6a0, #5a8f2a)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 32, color: 'rgba(255,255,255,0.5)'
            }}>🌾</div>
          )
        }
        <div className="land-card__badge">{land.status.replace('_', ' ')}</div>
        {land.isVerified && <div className="land-card__verified">✅</div>}
      </div>
      <div className="land-card__body">
        <div className="land-card__title">{land.title}</div>
        <div className="land-card__loc">📍 {land.location?.state} · {land.sizeHectares}ha</div>
        <div className="land-card__tags">
          <span className="tag tag--green">{land.soilType}</span>
          {land.waterAccess?.hasIrrigation && <span className="tag tag--teal">Irrigated</span>}
          {land.waterAccess?.hasRiver && <span className="tag tag--teal">River</span>}
          {land.features?.slice(0, 2).map(f => <span key={f} className="tag tag--amber">{f}</span>)}
        </div>
        <div className="land-card__footer">
          <div className="land-card__price">
            ₦{land.pricePerYear?.toLocaleString()}<span>/year</span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--muted)' }}>{land.ownerId?.name}</div>
        </div>
      </div>
    </div>
  </Link>
);

export default function LandsPage() {
  const { isLandowner } = useAuth();
  const [lands, setLands] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ status: 'available', soilType: '', state: '' });

  const loadLands = useCallback(async () => {
    setLoading(true);
    try {
      const params = { ...filters, page, limit: 12 };
      if (filters.state) params.state = filters.state;
      const { data } = await landsAPI.getAll(params);
      setLands(data.lands);
      setTotal(data.total);
      setPages(data.pages);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => { loadLands(); }, [loadLands]);

  const filtered = search
    ? lands.filter(l =>
        l.title.toLowerCase().includes(search.toLowerCase()) ||
        l.location?.state?.toLowerCase().includes(search.toLowerCase()) ||
        l.soilType?.toLowerCase().includes(search.toLowerCase())
      )
    : lands;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Find Land</h1>
          <p style={{ color: 'var(--muted)', fontSize: 14, marginTop: 4 }}>
            {total} farmlands available across Nigeria
          </p>
        </div>
        {isLandowner && (
          <Link to="/lands/new" className="btn btn--primary">+ List My Land</Link>
        )}
      </div>

      <div className="filters">
        <input
          className="search-input"
          placeholder="Search by name, state, soil type..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        {['available', 'under_contract'].map(s => (
          <button
            key={s}
            className={`filter-pill ${filters.status === s ? 'filter-pill--active' : ''}`}
            onClick={() => setFilters(f => ({ ...f, status: s }))}
          >
            {s === 'available' ? '✅ Available' : '📋 Contracted'}
          </button>
        ))}

        <select
          className="form-select"
          style={{ maxWidth: 160, padding: '6px 12px' }}
          value={filters.soilType}
          onChange={e => setFilters(f => ({ ...f, soilType: e.target.value }))}
        >
          <option value="">All Soil Types</option>
          {SOIL_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>

        <button
          className="filter-pill"
          onClick={() => { setFilters({ status: 'available', soilType: '', state: '' }); setSearch(''); }}
        >
          Clear
        </button>
      </div>

      {loading ? (
        <div className="spinner" />
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">🌾</div>
          <div className="empty-state__title">No lands found</div>
          <div className="empty-state__desc">Try adjusting your filters</div>
        </div>
      ) : (
        <>
          <div className="grid-3">
            {filtered.map(land => <LandCard key={land._id} land={land} />)}
          </div>

          {/* Pagination */}
          {pages > 1 && (
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: '2rem' }}>
              <button className="btn btn--outline" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
              <span style={{ padding: '8px 16px', fontSize: 13, color: 'var(--muted)' }}>Page {page} of {pages}</span>
              <button className="btn btn--outline" disabled={page === pages} onClick={() => setPage(p => p + 1)}>Next →</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
