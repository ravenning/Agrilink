import React, { useEffect, useState } from 'react';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([adminAPI.getStats(), adminAPI.getUsers(), adminAPI.getDisputes()])
      .then(([s, u, d]) => {
        setStats(s.data.stats);
        setUsers(u.data.users);
        setDisputes(d.data.disputes);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSuspend = async (id, name) => {
    if (!window.confirm(`Toggle suspension for ${name}?`)) return;
    try {
      await adminAPI.suspendUser(id);
      toast.success('User status updated.');
      const { data } = await adminAPI.getUsers();
      setUsers(data.users);
    } catch { toast.error('Failed.'); }
  };

  const handleVerifyLand = async (id) => {
    try {
      await adminAPI.verifyLand(id);
      toast.success('Land verified!');
    } catch { toast.error('Failed.'); }
  };

  const handleResolveDispute = async (id) => {
    const resolution = window.prompt('Enter resolution details:');
    if (!resolution) return;
    try {
      await adminAPI.resolveDispute?.(id, resolution);
      toast.success('Dispute resolved!');
      const { data } = await adminAPI.getDisputes();
      setDisputes(data.disputes);
    } catch { toast.error('Failed.'); }
  };

  if (loading) return <div className="spinner" />;

  const TABS = ['overview', 'users', 'disputes'];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Admin Panel</h1>
          <p style={{ color: 'var(--muted)', fontSize: 14, marginTop: 4 }}>
            Platform management and monitoring
          </p>
        </div>
        <span className="badge badge--active" style={{ padding: '6px 14px', fontSize: 12 }}>● System Online</span>
      </div>

      {/* Platform stats */}
      <div className="stat-grid">
        <div className="stat-card"><div className="stat-card__label">Farmers</div><div className="stat-card__value">{stats?.users?.farmers}</div></div>
        <div className="stat-card"><div className="stat-card__label">Landowners</div><div className="stat-card__value">{stats?.users?.landowners}</div></div>
        <div className="stat-card"><div className="stat-card__label">Active Contracts</div><div className="stat-card__value">{stats?.contracts?.active}</div></div>
        <div className="stat-card"><div className="stat-card__label">Disputes Open</div><div className="stat-card__value" style={{ color: 'var(--coral-600)' }}>{stats?.contracts?.disputed}</div></div>
        <div className="stat-card"><div className="stat-card__label">Pending Contracts</div><div className="stat-card__value" style={{ color: 'var(--amber-600)' }}>{stats?.contracts?.pending}</div></div>
        <div className="stat-card"><div className="stat-card__label">Completion Rate</div><div className="stat-card__value" style={{ fontSize: 22 }}>{stats?.contracts?.completionRate}</div></div>
        <div className="stat-card"><div className="stat-card__label">Available Lands</div><div className="stat-card__value">{stats?.lands?.available}</div></div>
        <div className="stat-card"><div className="stat-card__label">Total Revenue</div><div className="stat-card__value" style={{ fontSize: 18 }}>₦{stats?.revenue?.total?.toLocaleString() || 0}</div></div>
      </div>

      {/* Tabs */}
      <div className="filters" style={{ marginBottom: '1rem' }}>
        {TABS.map(t => (
          <button key={t} className={`filter-pill ${tab === t ? 'filter-pill--active' : ''}`} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid-2">
          <div className="card">
            <div className="card__header"><span className="card__title">Contract Breakdown</span></div>
            {[
              ['Active', stats?.contracts?.active, 'var(--green-400)'],
              ['Pending', stats?.contracts?.pending, 'var(--amber-400)'],
              ['Completed', stats?.contracts?.completed, 'var(--gray-400)'],
              ['Disputed', stats?.contracts?.disputed, 'var(--coral-400)'],
            ].map(([label, val, color]) => {
              const total = stats?.contracts?.total || 1;
              return (
                <div key={label} style={{ marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <span>{label}</span><span style={{ fontWeight: 600 }}>{val}</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${(val / total) * 100}%`, background: color }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="card">
            <div className="card__header"><span className="card__title">Open Disputes ({disputes.length})</span></div>
            {disputes.length === 0 ? (
              <div className="empty-state" style={{ padding: '1.5rem' }}>
                <div className="empty-state__icon">✅</div>
                <div className="empty-state__title">No open disputes</div>
              </div>
            ) : disputes.map(d => (
              <div key={d._id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{d.contractNumber}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>{d.landId?.title}</div>
                    <div style={{ fontSize: 11, color: 'var(--coral-600)', marginTop: 2 }}>{d.dispute?.reason}</div>
                  </div>
                  <button className="btn btn--outline btn--sm" onClick={() => handleResolveDispute(d._id)}>Resolve</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th><th>Role</th><th>Location</th><th>Verified</th><th>Status</th><th>Joined</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{u.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{u.email}</div>
                    </td>
                    <td><span className={`tag tag--${u.role === 'farmer' ? 'green' : u.role === 'landowner' ? 'teal' : 'amber'}`}>{u.role}</span></td>
                    <td style={{ color: 'var(--muted)', fontSize: 12 }}>{u.location?.state || '—'}</td>
                    <td>{u.isVerified ? '✅' : '—'}</td>
                    <td><span className={`badge badge--${u.isActive ? 'active' : 'rejected'}`}>{u.isActive ? 'active' : 'suspended'}</span></td>
                    <td style={{ color: 'var(--muted)', fontSize: 12 }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>
                      <button className="btn btn--outline btn--sm" onClick={() => handleSuspend(u._id, u.name)}>
                        {u.isActive ? 'Suspend' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'disputes' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Contract</th><th>Land</th><th>Farmer</th><th>Owner</th><th>Reason</th><th>Filed</th><th>Action</th></tr>
              </thead>
              <tbody>
                {disputes.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--muted)', padding: '2rem' }}>No disputes found</td></tr>
                ) : disputes.map(d => (
                  <tr key={d._id}>
                    <td style={{ fontWeight: 600 }}>{d.contractNumber}</td>
                    <td style={{ fontSize: 12 }}>{d.landId?.title}</td>
                    <td style={{ fontSize: 12 }}>{d.farmerId?.name}</td>
                    <td style={{ fontSize: 12 }}>{d.ownerId?.name}</td>
                    <td style={{ fontSize: 12, color: 'var(--coral-600)', maxWidth: 160 }}>{d.dispute?.reason}</td>
                    <td style={{ fontSize: 11, color: 'var(--muted)' }}>{d.dispute?.filedAt ? new Date(d.dispute.filedAt).toLocaleDateString() : '—'}</td>
                    <td><button className="btn btn--green btn--sm" onClick={() => handleResolveDispute(d._id)}>Resolve</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
