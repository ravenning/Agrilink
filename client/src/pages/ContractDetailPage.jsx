// ContractDetailPage.jsx
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { contractsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function ContractDetailPage() {
  const { id } = useParams();
  const { isLandowner, isFarmer } = useAuth();
  const [contract, setContract] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    contractsAPI.getById(id)
      .then(r => setContract(r.data.contract))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [id]);

  const handleAction = async (action) => {
    try {
      if (action === 'approve') await contractsAPI.approve(id);
      else if (action === 'reject') {
        const reason = window.prompt('Reason for rejection:');
        if (!reason) return;
        await contractsAPI.reject(id, reason);
      } else if (action === 'complete') await contractsAPI.complete(id);
      toast.success('Action completed!');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    }
  };

  if (loading) return <div className="spinner" />;
  if (!contract) return <div>Contract not found.</div>;

  return (
    <div>
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/contracts" style={{ color: 'var(--muted)', fontSize: 13 }}>← Back to Contracts</Link>
      </div>
      <div className="page-header">
        <div>
          <h1>Contract {contract.contractNumber}</h1>
          <p style={{ color: 'var(--muted)', marginTop: 4 }}>
            {contract.landId?.title} · {contract.landId?.location?.state}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <span className={`badge badge--${contract.status}`} style={{ padding: '6px 14px', fontSize: 13 }}>{contract.status}</span>
          {isLandowner && contract.status === 'pending' && (
            <>
              <button className="btn btn--green" onClick={() => handleAction('approve')}>✓ Approve</button>
              <button className="btn btn--danger" onClick={() => handleAction('reject')}>✕ Reject</button>
            </>
          )}
          {contract.status === 'active' && (
            <button className="btn btn--outline" onClick={() => handleAction('complete')}>Mark Complete</button>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Contract Details</h3>
          {[
            ['Farmer', contract.farmerId?.name],
            ['Landowner', contract.ownerId?.name],
            ['Start Date', contract.startDate ? format(new Date(contract.startDate), 'PPP') : '—'],
            ['End Date', contract.endDate ? format(new Date(contract.endDate), 'PPP') : '—'],
            ['Duration', `${contract.durationMonths || '—'} months`],
            ['Total Value', `₦${contract.totalAmount?.toLocaleString()}`],
            ['Payment Terms', contract.paymentTerms?.replace('_', ' ')],
            ['Intended Crop', contract.intendedCrop || '—'],
          ].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
              <span style={{ color: 'var(--muted)' }}>{k}</span>
              <span style={{ fontWeight: 500 }}>{v}</span>
            </div>
          ))}
        </div>

        <div>
          <div className="card" style={{ marginBottom: '1rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>Activity Log</h3>
            {contract.activityLog?.length === 0 ? (
              <div style={{ color: 'var(--muted)', fontSize: 13 }}>No activity yet</div>
            ) : (
              contract.activityLog?.map((a, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green-400)', marginTop: 4, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 500 }}>{a.action}</div>
                    {a.note && <div style={{ color: 'var(--muted)' }}>{a.note}</div>}
                    <div style={{ color: 'var(--muted)', fontSize: 10, marginTop: 2 }}>
                      {a.timestamp ? format(new Date(a.timestamp), 'PPp') : ''}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {contract.payments?.length > 0 && (
            <div className="card">
              <h3 style={{ marginBottom: '1rem' }}>Payments</h3>
              {contract.payments.map((p, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                  <div>
                    <div style={{ fontWeight: 500 }}>₦{p.amount?.toLocaleString()}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{p.method} · {p.reference}</div>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>{p.paidAt ? format(new Date(p.paidAt), 'PP') : ''}</div>
                </div>
              ))}
              <div style={{ paddingTop: 10, display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                <span>Total Paid</span>
                <span style={{ color: 'var(--green-600)' }}>₦{contract.totalPaid?.toLocaleString()}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
