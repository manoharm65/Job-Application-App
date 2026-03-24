import { useMemo, useState } from 'react';
import {
  useCreateJobMutation,
  useDeleteJobMutation,
  useGetJobsQuery,
  useUpdateJobMutation,
} from '../services/api';

const empty = { title: '', company: '', location: '', description: '' };

export default function AdminJobsPage() {
  const { data, isLoading, error, refetch } = useGetJobsQuery();
  const [createJob, createState] = useCreateJobMutation();
  const [updateJob, updateState] = useUpdateJobMutation();
  const [deleteJob, deleteState] = useDeleteJobMutation();

  const jobs = useMemo(() => data?.jobs || [], [data]);

  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [notice, setNotice] = useState('');
  const [noticeIsError, setNoticeIsError] = useState(false);

  function startEdit(job) {
    setEditingId(job.id);
    setForm({ title: job.title, company: job.company, location: job.location, description: job.description });
  }

  function reset() {
    setEditingId(null);
    setForm(empty);
  }

  async function onSubmit(e) {
    e.preventDefault();
    setNotice('');
    try {
      if (editingId) {
        await updateJob({ id: editingId, ...form }).unwrap();
        setNoticeIsError(false);
        setNotice('Job updated.');
      } else {
        await createJob(form).unwrap();
        setNoticeIsError(false);
        setNotice('Job created.');
      }
      reset();
    } catch (e2) {
      setNoticeIsError(true);
      setNotice(e2?.data?.error || 'Save failed');
    }
  }

  async function onDelete(id) {
    if (!confirm('Delete this job?')) return;
    setNotice('');
    try {
      await deleteJob(id).unwrap();
      setNoticeIsError(false);
      setNotice('Job deleted.');
    } catch (e2) {
      setNoticeIsError(true);
      setNotice(e2?.data?.error || 'Delete failed');
    }
  }

  const busy = createState.isLoading || updateState.isLoading || deleteState.isLoading;

  return (
    <div className="grid">
      <div className="pageHeader">
        <div>
          <h2 className="pageTitle">Admin: Jobs</h2>
          <div className="muted">Create and manage job posts.</div>
        </div>
        <div className="toolbar">
          <button className="buttonSecondary" onClick={() => refetch()}>Refresh</button>
        </div>
      </div>

      {notice && <div className={`notice${noticeIsError ? ' noticeError' : ''}`}>{notice}</div>}

      <div className="card">
        <div className="row" style={{ alignItems: 'center' }}>
          <div className="title">{editingId ? 'Edit job' : 'Create job'}</div>
          {editingId && <span className="badge badgeHighlight">Editing</span>}
        </div>

        <form onSubmit={onSubmit} className="form" style={{ marginTop: 10 }}>
          <div className="formRow">
            <input
              className="input"
              style={{ flex: 1, minWidth: 200 }}
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Title"
            />
            <input
              className="input"
              style={{ flex: 1, minWidth: 200 }}
              value={form.company}
              onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
              placeholder="Company"
            />
            <input
              className="input"
              style={{ flex: 1, minWidth: 200 }}
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              placeholder="Location"
            />
          </div>
          <textarea
            className="textarea"
            rows={4}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Description"
          />

          <div className="toolbar">
            <button className="button" disabled={busy} type="submit">
              {editingId ? 'Update job' : 'Create job'}
            </button>
            {editingId && (
              <button className="buttonSecondary" disabled={busy} type="button" onClick={reset}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {isLoading && <div className="notice">Loading…</div>}
      {error && <div className="notice noticeError">Failed to load jobs</div>}

      <div className="grid">
        {jobs.map((job) => (
          <div key={job.id} className="card">
            <div className="row">
              <div className="title">{job.title}</div>
              <span className="badge badgeWarm">{job.location}</span>
            </div>
            <div className="muted">{job.company}</div>
            <div className="muted" style={{ whiteSpace: 'pre-wrap', marginTop: 8 }}>{job.description}</div>
            <div className="toolbar" style={{ marginTop: 12 }}>
              <button className="buttonSecondary" disabled={busy} onClick={() => startEdit(job)}>
                Edit
              </button>
              <button className="buttonDanger" disabled={busy} onClick={() => onDelete(job.id)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {!isLoading && jobs.length === 0 && <div className="notice">No jobs yet.</div>}
    </div>
  );
}
