import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

const NIGERIAN_STATES = ['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara'];

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    state: user?.location?.state || '',
    farmingExperience: user?.farmingExperience || '',
    cropsSpecialty: user?.cropsSpecialty?.join(', ') || '',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [changingPw, setChangingPw] = useState(false);

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));
  const setPw = (key) => (e) => setPwForm(f => ({ ...f, [key]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        phone: form.phone,
        location: { state: form.state },
        ...(user?.role === 'farmer' ? {
          farmingExperience: parseInt(form.farmingExperience) || 0,
          cropsSpecialty: form.cropsSpecialty.split(',').map(s => s.trim()).filter(Boolean),
        } : {})
      };
      const { data } = await authAPI.updateProfile(payload);
      updateUser(data.user);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirm) {
      toast.error('New passwords do not match.');
      return;
    }
    setChangingPw(true);
    try {
      await authAPI.changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      toast.success('Password changed successfully!');
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password.');
    } finally {
      setChangingPw(false);
    }
  };

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U';

  return (
    <div style={{ maxWidth: 720 }}>
      <h1 style={{ marginBottom: '0.25rem' }}>My Profile</h1>
      <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: '1.5rem' }}>Manage your account settings</p>

      {/* Avatar card */}
      <div className="card" style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
        <div style={{
          width: 72, height: 72, borderRadius: '50%',
          background: 'var(--green-400)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 28, fontWeight: 700, color: '#fff', flexShrink: 0
        }}>{initials}</div>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{user?.name}</div>
          <div style={{ fontSize: 13, color: 'var(--muted)' }}>{user?.email}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
            <span className={`tag tag--${user?.role === 'farmer' ? 'green' : user?.role === 'landowner' ? 'teal' : 'amber'}`}>
              {user?.role}
            </span>
            {user?.isVerified && <span className="tag tag--green">✅ Verified</span>}
            <span className="tag" style={{ background: 'var(--gray-50)', color: 'var(--gray-600)' }}>
              {user?.location?.state || 'No state set'}
            </span>
          </div>
        </div>
      </div>

      {/* Profile form */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '1.25rem' }}>Personal Information</h3>
        <form onSubmit={handleSave}>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" value={form.name} onChange={set('name')} required />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input className="form-input" placeholder="e.g. 08012345678" value={form.phone} onChange={set('phone')} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">State</label>
            <select className="form-select" value={form.state} onChange={set('state')}>
              <option value="">Select state</option>
              {NIGERIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          {user?.role === 'farmer' && (
            <>
              <div className="form-group">
                <label className="form-label">Years of Farming Experience</label>
                <input type="number" className="form-input" min="0" max="50" value={form.farmingExperience} onChange={set('farmingExperience')} />
              </div>
              <div className="form-group">
                <label className="form-label">Crops Specialty (comma-separated)</label>
                <input className="form-input" placeholder="e.g. Maize, Rice, Cassava" value={form.cropsSpecialty} onChange={set('cropsSpecialty')} />
              </div>
            </>
          )}
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>

      {/* Password form */}
      <div className="card">
        <h3 style={{ marginBottom: '1.25rem' }}>Change Password</h3>
        <form onSubmit={handleChangePassword}>
          <div className="form-group">
            <label className="form-label">Current Password</label>
            <input type="password" className="form-input" value={pwForm.currentPassword} onChange={setPw('currentPassword')} required />
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input type="password" className="form-input" minLength={6} value={pwForm.newPassword} onChange={setPw('newPassword')} required />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input type="password" className="form-input" value={pwForm.confirm} onChange={setPw('confirm')} required />
            </div>
          </div>
          <button type="submit" className="btn btn--primary" disabled={changingPw}>
            {changingPw ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
