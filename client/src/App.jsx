import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';

// Pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import LandsPage from './pages/LandsPage';
import LandDetailPage from './pages/LandDetailPage';
import ContractsPage from './pages/ContractsPage';
import ContractDetailPage from './pages/ContractDetailPage';
import MapPage from './pages/MapPage';
import AdminPage from './pages/AdminPage';
import ProfilePage from './pages/ProfilePage';
import AddLandPage from './pages/AddLandPage';
import NotFoundPage from './pages/NotFoundPage';

// Layout
import Layout from './components/common/Layout';

// Route guards
const PrivateRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div className="loading-screen">Loading AgriLink...</div>;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

const AdminRoute = ({ children }) => {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  if (loading) return <div className="loading-screen">Loading...</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return children;
};

const PublicRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
};

const AppRoutes = () => (
  <Routes>
    {/* Public */}
    <Route path="/" element={<Navigate to="/dashboard" replace />} />
    <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
    <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

    {/* Private — inside main layout */}
    <Route element={<PrivateRoute><Layout /></PrivateRoute>}>
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/lands" element={<LandsPage />} />
      <Route path="/lands/add" element={<AddLandPage />} />
      <Route path="/lands/:id" element={<LandDetailPage />} />
      <Route path="/contracts" element={<ContractsPage />} />
      <Route path="/contracts/:id" element={<ContractDetailPage />} />
      <Route path="/map" element={<MapPage />} />
      <Route path="/profile" element={<ProfilePage />} />
    </Route>

    {/* Admin */}
    <Route path="/admin" element={<AdminRoute><Layout><AdminPage /></Layout></AdminRoute>} />

    {/* 404 */}
    <Route path="*" element={<NotFoundPage />} />
  </Routes>
);

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Router>
          <AppRoutes />
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: '#1a2e14',
                color: '#a8d666',
                border: '1px solid #3b6d11',
                fontFamily: 'DM Sans, sans-serif',
                fontSize: '13px',
              },
              success: { iconTheme: { primary: '#a8d666', secondary: '#1a2e14' } },
              error: {
                style: { background: '#3d1a0e', color: '#f5a07a', border: '1px solid #993c1d' },
              }
            }}
          />
        </Router>
      </SocketProvider>
    </AuthProvider>
  );
}
