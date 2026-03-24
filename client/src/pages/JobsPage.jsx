import { useSelector } from 'react-redux';
import { useState } from 'react';
import { useApplyToJobMutation, useGetJobsQuery } from '../services/api';

function JobCard({ job, canApply, onApply, applying }) {
  return (
    <div className="card">
      <div className="row">
        <div className="title">{job.title}</div>
        <span className="badge badgeWarm">{job.location}</span>
      </div>
      <div className="muted">{job.company}</div>
      <div className="muted" style={{ whiteSpace: 'pre-wrap', marginTop: 8 }}>
        {job.description}
      </div>
      {canApply && (
        <div className="toolbar" style={{ marginTop: 10 }}>
          <button className="button" disabled={applying} onClick={() => onApply(job.id)}>
            {applying ? 'Applying…' : 'Apply'}
          </button>
        </div>
      )}
    </div>
  );
}

export default function JobsPage() {
  const { user } = useSelector((s) => s.auth);
  const { data, isLoading, error, refetch } = useGetJobsQuery();
  const [applyToJob, applyState] = useApplyToJobMutation();
  const [notice, setNotice] = useState('');
  const [noticeIsError, setNoticeIsError] = useState(false);

  async function onApply(jobId) {
    setNotice('');
    try {
      await applyToJob(jobId).unwrap();
      setNoticeIsError(false);
      setNotice('Applied successfully. Check Applications to track it.');
    } catch (e) {
      setNoticeIsError(true);
      setNotice(e?.data?.error || 'Apply failed');
    }
  }

  return (
    <div className="grid">
      <div className="pageHeader">
        <div>
          <h2 className="pageTitle">Jobs</h2>
          <div className="muted">Browse open roles and apply in one click.</div>
        </div>
        <div className="toolbar">
          <button className="buttonSecondary" onClick={() => refetch()}>Refresh</button>
        </div>
      </div>

      {notice && <div className={`notice${noticeIsError ? ' noticeError' : ''}`}>{notice}</div>}
      {isLoading && <div className="notice">Loading…</div>}
      {error && <div className="notice noticeError">Failed to load jobs</div>}

      <div className="grid">
        {(data?.jobs || []).map((job) => (
          <JobCard
            key={job.id}
            job={job}
            canApply={user?.role === 'candidate'}
            onApply={onApply}
            applying={applyState.isLoading}
          />
        ))}
      </div>

      {!isLoading && (data?.jobs || []).length === 0 && <div className="notice">No jobs yet.</div>}
      {user?.role !== 'candidate' && user && (
        <div className="notice">
          You are logged in as <span className="title">{user.role}</span>. Only candidates can apply.
        </div>
      )}
      {!user && (
        <div className="notice">
          Login as <span className="title">candidate</span> to apply.
        </div>
      )}
    </div>
  );
}
