import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuth } from './hooks/useAuth.jsx';
import { applyTheme, loadSavedTheme } from './themes.js';
import Login from './pages/Login.jsx';
import Mail from './pages/Mail.jsx';
import Admin from './pages/Admin.jsx';
import Calendar from './pages/Calendar.jsx';
import Rules from './pages/Rules.jsx';
import Files from './pages/Files.jsx';
import Teams from './pages/Teams.jsx';
import Compliance from './pages/Compliance.jsx';

export default function App() {
  const { user, loading } = useAuth();

  useEffect(() => { applyTheme(loadSavedTheme()); }, []);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-2)' }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="spin">
        <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" strokeOpacity="0.3"/>
        <path d="M21 12a9 9 0 0 0-9-9"/>
      </svg>
    </div>
  );

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/mail" replace /> : <Login />} />
      <Route path="/mail/*" element={user ? <Mail /> : <Navigate to="/login" replace />} />
      <Route path="/admin/*"    element={user?.admin ? <Admin /> : <Navigate to="/mail" replace />} />
      <Route path="/calendar/*" element={user ? <Calendar /> : <Navigate to="/login" replace />} />
      <Route path="/rules/*"    element={user ? <Rules />    : <Navigate to="/login" replace />} />
      <Route path="/files/*"    element={user ? <Files />   : <Navigate to="/login" replace />} />
      <Route path="/teams/*"      element={user ? <Teams />      : <Navigate to="/login" replace />} />
      <Route path="/compliance/*" element={user?.admin ? <Compliance /> : <Navigate to="/mail" replace />} />
      <Route path="/chat/*"       element={<Navigate to="/teams" replace />} />
      <Route path="/voice/*"    element={<Navigate to="/teams" replace />} />
      <Route path="*" element={<Navigate to={user ? '/mail' : '/login'} replace />} />
    </Routes>
  );
}
