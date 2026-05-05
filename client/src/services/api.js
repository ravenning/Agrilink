import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  timeout: 10000,
});

// Attach JWT to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('agrilink_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
API.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('agrilink_token');
      localStorage.removeItem('agrilink_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ── AUTH ──────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => API.post('/auth/register', data),
  login: (data) => API.post('/auth/login', data),
  getMe: () => API.get('/auth/me'),
  updateProfile: (data) => API.put('/auth/profile', data),
  changePassword: (data) => API.put('/auth/change-password', data),
};

// ── LANDS ─────────────────────────────────────────────────────────────────
export const landsAPI = {
  getAll: (params) => API.get('/lands', { params }),
  getNearby: (lat, lng, radius = 50) => API.get(`/lands/nearby?lat=${lat}&lng=${lng}&radius=${radius}`),
  getMy: () => API.get('/lands/my'),
  getById: (id) => API.get(`/lands/${id}`),
  create: (data) => API.post('/lands', data),
  update: (id, data) => API.put(`/lands/${id}`, data),
  delete: (id) => API.delete(`/lands/${id}`),
};

// ── CONTRACTS ─────────────────────────────────────────────────────────────
export const contractsAPI = {
  getAll: (params) => API.get('/contracts', { params }),
  getById: (id) => API.get(`/contracts/${id}`),
  create: (data) => API.post('/contracts', data),
  approve: (id) => API.put(`/contracts/${id}/approve`),
  reject: (id, reason) => API.put(`/contracts/${id}/reject`, { reason }),
  complete: (id) => API.put(`/contracts/${id}/complete`),
  dispute: (id, reason) => API.post(`/contracts/${id}/dispute`, { reason }),
  resolveDispute: (id, resolution) => API.put(`/contracts/${id}/resolve-dispute`, { resolution }),
  recordPayment: (id, data) => API.post(`/contracts/${id}/payment`, data),
};

// ── GPS ───────────────────────────────────────────────────────────────────
export const gpsAPI = {
  ping: (data) => API.post('/gps/ping', data),
  getLive: () => API.get('/gps/live'),
  getLandGeoJSON: (bounds) => API.get('/gps/lands', { params: { bounds } }),
  getBoundary: (landId) => API.get(`/gps/boundary/${landId}`),
  saveBoundary: (landId, coordinates) => API.put(`/gps/boundary/${landId}`, { coordinates }),
};

// ── USERS ─────────────────────────────────────────────────────────────────
export const usersAPI = {
  getProfile: (id) => API.get(`/users/${id}/profile`),
  getDashboard: () => API.get('/users/me/dashboard'),
  getFarmers: (params) => API.get('/users/role/farmers', { params }),
  getLandowners: (params) => API.get('/users/role/landowners', { params }),
};

// ── ADMIN ─────────────────────────────────────────────────────────────────
export const adminAPI = {
  getStats: () => API.get('/admin/stats'),
  getUsers: (params) => API.get('/admin/users', { params }),
  suspendUser: (id) => API.put(`/admin/users/${id}/suspend`),
  verifyUser: (id) => API.put(`/admin/users/${id}/verify`),
  verifyLand: (id) => API.put(`/admin/lands/${id}/verify`),
  getDisputes: () => API.get('/admin/disputes'),
  getActivity: () => API.get('/admin/activity'),
};

export default API;
