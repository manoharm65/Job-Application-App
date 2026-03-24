import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../features/auth/authSlice';

export default function NavBar() {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const linkClass = ({ isActive }) => `navLink${isActive ? ' navLinkActive' : ''}`;

  return (
    <header className="nav">
      <div className="navInner">
        <div className="navLinks">
          <NavLink to="/" className={linkClass} end>
            Jobs
          </NavLink>
          {user && (
            <NavLink to="/applications" className={linkClass}>
              Applications
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin/jobs" className={linkClass}>
              Admin
            </NavLink>
          )}
        </div>

        <div className="navRight">
        {user ? (
          <>
            <span className="badge">
              {user.name} ({user.role})
            </span>
            <button
              className="buttonSecondary"
              onClick={() => {
                dispatch(logout());
                navigate('/login');
              }}
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" className={linkClass}>
              Login
            </NavLink>
            <NavLink to="/signup" className={linkClass}>
              Signup
            </NavLink>
          </>
        )}
      </div>
      </div>
    </header>
  );
}
