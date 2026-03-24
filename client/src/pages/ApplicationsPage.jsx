import { useSelector } from 'react-redux';
import { useState } from 'react';
import { useGetApplicationsQuery, useUpdateApplicationMutation } from '../services/api';

export default function ApplicationsPage() {
  const { user } = useSelector((s) => s.auth);
  const { data, isLoading, error, refetch } = useGetApplicationsQuery();
  const [updateApplication] = useUpdateApplicationMutation();
  const [approvingId, setApprovingId] = useState(null);
  const [actionError, setActionError] = useState('');

  async function approveApplication(applicationId) {
    setActionError('');
    setApprovingId(applicationId);
    try {
      await updateApplication({ id: applicationId, status: 'approved' }).unwrap();
    } catch (e) {
      const message = e?.data?.error || e?.error || 'Failed to approve application';
      setActionError(typeof message === 'string' ? message : 'Failed to approve application');
    } finally {
      setApprovingId(null);
    }
  }

  function statusBadgeClass(status) {
    if (status === 'approved') return 'badge';
    return 'badge badgeHighlight';
  }

  return (
    <div className="grid">
      <div className="pageHeader">
        <div>
          <h2 className="pageTitle">Applications</h2>
          <div className="muted">{user?.role === 'admin' ? 'All candidates' : 'Your applications'}</div>
        </div>
        <div className="toolbar">
          <button className="buttonSecondary" onClick={() => refetch()}>Refresh</button>
        </div>
      </div>

      {isLoading && <div className="notice">Loading…</div>}
      {error && <div className="notice noticeError">Failed to load applications</div>}
      {!!actionError && <div className="notice noticeError">{actionError}</div>}

      <div className="grid">
        {(data?.applications || []).map((a) => (
          <div
            key={a.id}
            className={`card${user?.role === 'admin' && a.status !== 'approved' ? ' cardHighlight' : ''}`}
          >
            <div className="row">
              <div className="title">{a.job_title}</div>
              <span className={statusBadgeClass(a.status)}>{a.status}</span>
            </div>
            <div className="muted">{a.job_company}</div>

            {user?.role === 'admin' && (
              <div className="notice" style={{ marginTop: 10 }}>
                Candidate: <span className="title">{a.user_name}</span> — <span className="muted">{a.user_email}</span>
              </div>
            )}

            {user?.role === 'admin' && (
              <div className="toolbar" style={{ marginTop: 10 }}>
                <button
                  className="button"
                  disabled={approvingId === a.id || a.status === 'approved'}
                  onClick={() => approveApplication(a.id)}
                >
                  {a.status === 'approved' ? 'Approved' : approvingId === a.id ? 'Approving…' : 'Approve'}
                </button>
              </div>
            )}
            <div className="muted" style={{ marginTop: 10 }}>Applied: {a.created_at}</div>
          </div>
        ))}
      </div>

      {!isLoading && (data?.applications || []).length === 0 && (
        <div className="notice">No applications yet.</div>
      )}
    </div>
  );
}
