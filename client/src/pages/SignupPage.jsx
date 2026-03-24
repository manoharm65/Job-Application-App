import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { useSignupMutation } from '../services/api';
import { setCredentials } from '../features/auth/authSlice';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('candidate');
  const [signup, { isLoading }] = useSignupMutation();
  const [error, setError] = useState('');

  const dispatch = useDispatch();
  const navigate = useNavigate();

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const result = await signup({ name, email, password, role }).unwrap();
      dispatch(setCredentials(result));
      navigate('/');
    } catch (err) {
      setError(err?.data?.error || 'Signup failed');
    }
  }

  return (
    <div className="grid" style={{ maxWidth: 520, margin: '0 auto' }}>
      <div className="pageHeader">
        <h2 className="pageTitle">Signup</h2>
        <span className="badge">Get started</span>
      </div>

      <div className="card">
        {error && <div className="notice noticeError">{String(error)}</div>}

        <form onSubmit={onSubmit} className="form">
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name"
            autoComplete="name"
          />
          <input
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            autoComplete="email"
          />
          <input
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 6)"
            type="password"
            autoComplete="new-password"
          />

          <label className="grid" style={{ gap: 6 }}>
            <span className="muted">Role</span>
            <select className="select" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="candidate">Candidate</option>
              <option value="admin">Admin</option>
            </select>
          </label>

          <div className="toolbar">
            <button className="button" disabled={isLoading} type="submit">
              {isLoading ? 'Creating…' : 'Create account'}
            </button>
            <Link className="navLink" to="/login">
              I already have an account
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
