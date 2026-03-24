import './App.css'
import { Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';

import JobsPage from './pages/JobsPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ApplicationsPage from './pages/ApplicationsPage';
import AdminJobsPage from './pages/AdminJobsPage';

function App() {
  const { user } = useSelector((s) => s.auth);

  return (
    <div className="appShell">
      <NavBar />
      <div className="container">
        <Routes>
          <Route path="/" element={<JobsPage />} />
          <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
          <Route path="/signup" element={user ? <Navigate to="/" replace /> : <SignupPage />} />

          <Route element={<ProtectedRoute allowedRoles={['admin', 'candidate']} />}>
            <Route path="/applications" element={<ApplicationsPage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin/jobs" element={<AdminJobsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </div>
  );
}

export default App
