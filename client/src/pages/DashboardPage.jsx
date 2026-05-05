import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usersAPI } from '../services/api';

const StatCard = ({ label, value, sub, icon, color = 'green' }) => (
  <div className="stat-card">
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div>
        <div className="stat-card__label">{label}</div>
        <div className="stat-card__value">{value ?? '—'}</div>
        {sub && <div className="stat-card__sub">{sub}</div>}
      </div>
      <div style={{ fontSize: 24 }}>{icon}</div>
    </div>
  </div>
);

const ContractRow = ({ contract }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
    <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--green-50)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>📋</div>
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: 13, fontWeight: 600 }}>{contract.landId?.title || 'Land Contract'}</div>
      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{contract.contractNumber}</div>
    </div>
    <span className={`badge badge--${contract.status}`}>{contract.status}</span>
  </div>
);

export default function DashboardPage() {
  const { user, isFarmer, isLandowner, isAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    usersAPI.getDashboard()
      .then(r => setData(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{greeting()}, {user?.name?.split(' ')[0]} 🌱</h1>
          <p style={{ color: 'var(--muted)', fontSize: 14, marginTop: 4 }}>
            {isFarmer && 'Here\'s your farming activity overview.'}
            {isLandowner && 'Manage your land listings and rental income.'}
            {isAdmin && 'Full platform overview and management controls.'}
          </p>
        </div>
        {isFarmer && <Link to="/lands" className="btn btn--primary">Browse Lands →</Link>}
        {isLandowner && <Link to="/lands/add" className="btn btn--primary">+ List Land</Link>}
        {isAdmin && <Link to="/admin" className="btn btn--primary">Admin Panel →</Link>}
      </div>

      {/* Stats */}
      <div className="stat-grid">
        {isFarmer && data && (
          <>
            <StatCard label="Active Contracts" value={data.stats?.active} icon="📋" sub="Currently farming" />
            <StatCard label="Pending Requests" value={data.stats?.pending} icon="⏳" sub="Awaiting approval" />
            <StatCard label="Completed" value={data.stats?.completed} icon="✅" sub="Successfully finished" />
            <StatCard label="Nearby Lands" value={data.nearbyLands?.length} icon="🌾" sub="Available near you" />
          </>
        )}
        {isLandowner && data && (
          <>
            <StatCard label="My Lands" value={data.stats?.totalLands} icon="🌍" />
            <StatCard label="Available" value={data.stats?.availableLands} icon="✅" sub="Ready to lease" />
            <StatCard label="Pending Requests" value={data.stats?.pendingRequests} icon="⏳" sub="Awaiting your review" />
            <StatCard label="Total Revenue" value={`₦${(data.stats?.totalRevenue || 0).toLocaleString()}`} icon="💰" />
          </>
        )}
        {isAdmin && data && (
          <>
            <StatCard label="Total Users" value={data.stats?.users} icon="👥" />
            <StatCard label="Land Listings" value={data.stats?.lands} icon="🌾" />
            <StatCard label="All Contracts" value={data.stats?.contracts} icon="📋" />
          </>
        )}
      </div>

      {/* Content sections */}
      <div className="grid-2" style={{ marginTop: '1.5rem' }}>
        {/* Recent contracts */}
        <div className="card">
          <div className="card__header">
            <span className="card__title">
              {isFarmer ? 'My Contracts' : isLandowner ? 'Pending Approvals' : 'Recent Contracts'}
            </span>
            <Link to="/contracts" className="btn btn--outline btn--sm">View all</Link>
          </div>
          {(data?.recentContracts || data?.pendingContracts || []).length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">📋</div>
              <div className="empty-state__title">No contracts yet</div>
              <div className="empty-state__desc">
                {isFarmer ? 'Request land to create your first contract.' : 'Your incoming requests will appear here.'}
              </div>
            </div>
          ) : (
            (data?.recentContracts || data?.pendingContracts || []).slice(0, 5).map(c => (
              <ContractRow key={c._id} contract={c} />
            ))
          )}
        </div>

        {/* Available lands or my lands */}
        <div className="card">
          <div className="card__header">
            <span className="card__title">{isLandowner ? 'My Listings' : 'Nearby Available Lands'}</span>
            <Link to="/lands" className="btn btn--outline btn--sm">Browse all</Link>
          </div>
          {(data?.nearbyLands || data?.myLands || []).length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">🌾</div>
              <div className="empty-state__title">No lands found</div>
            </div>
          ) : (
            (data?.nearbyLands || data?.myLands || []).slice(0, 5).map(land => (
              <Link to={`/lands/${land._id}`} key={land._id} style={{ textDecoration: 'none' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--green-50)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>🌾</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{land.title}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{land.sizeHectares}ha · {land.soilType}</div>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--green-600)' }}>₦{land.pricePerYear?.toLocaleString()}</div>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card__title" style={{ marginBottom: '1rem' }}>Quick Actions</div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link to="/lands" className="btn btn--outline">🌾 Browse Lands</Link>
          <Link to="/contracts" className="btn btn--outline">📋 My Contracts</Link>
          <Link to="/map" className="btn btn--outline">🗺️ Open GPS Map</Link>
          {isAdmin && <Link to="/admin" className="btn btn--outline">⚙️ Admin Panel</Link>}
          <Link to="/profile" className="btn btn--outline">👤 Edit Profile</Link>
        </div>
      </div>
    </div>
  );
}
