import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { contractsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const StatusBadge = ({ status }) => (
  <span className={`badge badge--${status}`}>{status}</span>
);

export default function ContractsPage() {
  const { isFarmer, isLandowner, isAdmin } = useAuth();
  const [contracts, setContracts] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = filter !== 'all' ? { status: filter } : {};
      const { data } = await contractsAPI.getAll(params);
      setContracts(data.contracts);
    } catch (err) {
      toast.error('Failed to load contracts');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const handleApprove = async (id) => {
    try {
      await contractsAPI.approve(id);
      toast.success('Contract approved!');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve');
    }
  };

  const handleReject = async (id) => {
    const reason = window.prompt('Reason for rejection:');
    if (!reason) return;
    try {
      await contractsAPI.reject(id, reason);
      toast.success('Contract rejected.');
      load();
    } catch (err) {
      toast.error('Failed to reject');
    }
  };

  const handleComplete = async (id) => {
    if (!window.confirm('Mark this contract as completed?')) return;
    try {
      await contractsAPI.complete(id);
      toast.success('Contract completed!');
      load();
    } catch (err) {
      toast.error('Failed to complete');
    }
  };

  const FILTERS = ['all', 'pending', 'active', 'completed', 'rejected', 'disputed'];

  const stats = {
    active: contracts.filter(c => c.status === 'active').length,
    pending: contracts.filter(c => c.status === 'pending').length,
    completed: contracts.filter(c => c.status === 'completed').length,
    totalValue: contracts.reduce((s, c) => s + (c.totalAmount || 0), 0),
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Contracts</h1>
          <p style={{ color: 'var(--muted)', fontSize: 14, marginTop: 4 }}>
            Manage your land rental agreements
          </p>
        </div>
        {isFarmer && <Link to="/lands" className="btn btn--primary">+ Request Land</Link>}
      </div>

      {/* Summary stats */}
      <div className="stat-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="stat-card">
          <div className="stat-card__label">Active</div>
          <div className="stat-card__value" style={{ color: 'var(--green-600)' }}>{stats.active}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Pending</div>
          <div className="stat-card__value" style={{ color: 'var(--amber-600)' }}>{stats.pending}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Completed</div>
          <div className="stat-card__value" style={{ color: 'var(--gray-600)' }}>{stats.completed}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Total Value</div>
          <div className="stat-card__value" style={{ fontSize: 20 }}>₦{stats.totalValue.toLocaleString()}</div>
        </div>
      </div>

      <div className="filters">
        {FILTERS.map(f => (
          <button
            key={f}
            className={`filter-pill ${filter === f ? 'filter-pill--active' : ''}`}
            onClick={() => setFilter(f)}
          >
            {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div className="spinner" />
        ) : contracts.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon">📋</div>
            <div className="empty-state__title">No contracts found</div>
            <div className="empty-state__desc">
              {isFarmer ? 'Browse available lands to create your first contract.' : 'Contracts will appear here once farmers request your land.'}
            </div>
            {isFarmer && <Link to="/lands" className="btn btn--primary">Browse Lands</Link>}
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Contract #</th>
                  <th>Land</th>
                  {!isFarmer && <th>Farmer</th>}
                  {!isLandowner && <th>Owner</th>}
                  <th>Duration</th>
                  <th>Value</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {contracts.map(c => (
                  <tr key={c._id}>
                    <td>
                      <Link to={`/contracts/${c._id}`} style={{ fontWeight: 600, color: 'var(--green-600)' }}>
                        {c.contractNumber}
                      </Link>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{c.landId?.title || 'N/A'}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{c.landId?.location?.state}</div>
                    </td>
                    {!isFarmer && <td>{c.farmerId?.name}</td>}
                    {!isLandowner && <td>{c.ownerId?.name}</td>}
                    <td style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {c.startDate ? format(new Date(c.startDate), 'MMM yyyy') : '—'} –{' '}
                      {c.endDate ? format(new Date(c.endDate), 'MMM yyyy') : '—'}
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--green-600)' }}>
                      ₦{c.totalAmount?.toLocaleString()}
                    </td>
                    <td><StatusBadge status={c.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link to={`/contracts/${c._id}`} className="btn btn--outline btn--sm">View</Link>
                        {isLandowner && c.status === 'pending' && (
                          <>
                            <button className="btn btn--green btn--sm" onClick={() => handleApprove(c._id)}>✓ Approve</button>
                            <button className="btn btn--danger btn--sm" onClick={() => handleReject(c._id)}>✕</button>
                          </>
                        )}
                        {c.status === 'active' && (
                          <button className="btn btn--outline btn--sm" onClick={() => handleComplete(c._id)}>Complete</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
