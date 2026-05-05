import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

const NavItem = ({ to, icon, label, badge }) => (
  <NavLink
    to={to}
    className={({ isActive }) =>
      `nav-item ${isActive ? 'nav-item--active' : ''}`
    }
  >
    <span className="nav-item__icon">{icon}</span>
    <span className="nav-item__label">{label}</span>
    {badge > 0 && <span className="nav-item__badge">{badge}</span>}
  </NavLink>
);

export default function Layout() {
  const { user, logout, isAdmin, isFarmer, isLandowner } = useAuth();
  const { connected, unreadCount, notifications, markRead } = useSocket();
  const navigate = useNavigate();
  const [showNotif, setShowNotif] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U';

  return (
    <div className={`layout ${sidebarOpen ? 'layout--sidebar-open' : ''}`}>
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar__header">
          <div className="sidebar__logo">
            <span className="sidebar__logo-icon">🌿</span>
            <span className="sidebar__logo-text">AgriLink</span>
          </div>
          <button className="sidebar__toggle" onClick={() => setSidebarOpen(o => !o)}>
            {sidebarOpen ? '←' : '→'}
          </button>
        </div>

        <nav className="sidebar__nav">
          <NavItem to="/dashboard" icon="⊞" label="Dashboard" />
          <NavItem to="/lands" icon="🌾" label="Find Land" />
          <NavItem to="/contracts" icon="📋" label="Contracts" />
          <NavItem to="/map" icon="🗺️" label="GPS Map" />
          {isAdmin && <NavItem to="/admin" icon="⚙️" label="Admin Panel" />}
          <NavItem to="/profile" icon="👤" label="My Profile" />
        </nav>

        <div className="sidebar__footer">
          <div className="sidebar__user">
            <div className="sidebar__avatar">{initials}</div>
            <div className="sidebar__user-info">
              <div className="sidebar__user-name">{user?.name}</div>
              <div className="sidebar__user-role">{user?.role}</div>
            </div>
          </div>
          <div className={`sidebar__status ${connected ? 'sidebar__status--online' : ''}`}>
            {connected ? '● Live' : '○ Offline'}
          </div>
          <button className="sidebar__logout" onClick={logout}>Sign Out</button>
        </div>
      </aside>

      {/* Main content */}
      <div className="main-content">
        {/* Topbar */}
        <header className="topbar">
          <div className="topbar__left">
            <button className="topbar__menu-btn" onClick={() => setSidebarOpen(o => !o)}>☰</button>
          </div>
          <div className="topbar__right">
            {/* Notifications */}
            <div className="notif-wrapper">
              <button
                className="topbar__icon-btn"
                onClick={() => setShowNotif(o => !o)}
              >
                🔔
                {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
              </button>
              {showNotif && (
                <div className="notif-dropdown">
                  <div className="notif-header">
                    <span>Notifications</span>
                    <button onClick={() => setShowNotif(false)}>✕</button>
                  </div>
                  {notifications.length === 0 ? (
                    <div className="notif-empty">No notifications yet</div>
                  ) : (
                    notifications.slice(0, 10).map(n => (
                      <div
                        key={n.id}
                        className={`notif-item ${!n.read ? 'notif-item--unread' : ''}`}
                        onClick={() => markRead(n.id)}
                      >
                        <div className="notif-item__msg">{n.message}</div>
                        <div className="notif-item__time">
                          {new Date(n.timestamp).toLocaleTimeString()}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="topbar__user" onClick={() => navigate('/profile')}>
              <div className="topbar__avatar">{initials}</div>
              <span className="topbar__role-tag">{user?.role}</span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
