import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { useLoginMutation } from '../services/api';
import { setCredentials } from '../features/auth/authSlice';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [login, { isLoading }] = useLoginMutation();
  const [error, setError] = useState('');

  const dispatch = useDispatch();
  const navigate = useNavigate();

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const result = await login({ email, password }).unwrap();
      dispatch(setCredentials(result));
      navigate('/');
    } catch (err) {
      setError(err?.data?.error || 'Login failed');
    }
  }

  return (
    <div className="grid" style={{ maxWidth: 520, margin: '0 auto' }}>
      <div className="pageHeader">
        <h2 className="pageTitle">Login</h2>
        <span className="badge">Welcome back</span>
      </div>

      <div className="card">
        {error && <div className="notice noticeError">{String(error)}</div>}

        <form onSubmit={onSubmit} className="form">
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
            placeholder="Password"
            type="password"
            autoComplete="current-password"
          />

          <div className="toolbar">
            <button className="button" disabled={isLoading} type="submit">
              {isLoading ? 'Logging in…' : 'Login'}
            </button>
            <Link className="navLink" to="/signup">
              Create account
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
