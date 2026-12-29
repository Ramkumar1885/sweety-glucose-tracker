import { useState } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes } from 'react-router-dom';
import { clearSession, getSession, saveSession } from './api.js';
import AuthPage from './pages/AuthPage.jsx';
import ReadingsPage from './pages/ReadingsPage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';

export default function App() {
  const [session, setSession] = useState(getSession);

  function login(newSession) {
    saveSession(newSession);
    setSession(newSession);
  }

  function logout() {
    clearSession();
    setSession(null);
  }

  if (!session) {
    return (
      <Routes>
        <Route path="/login" element={<AuthPage key="login" mode="login" onLogin={login} />} />
        <Route path="/signup" element={<AuthPage key="signup" mode="signup" onLogin={login} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<Layout user={session.user} onLogout={logout} />}>
        <Route path="/" element={<ReadingsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

function Layout({ user, onLogout }) {
  return (
    <>
      <header className="header">
        <div className="header-inner">
          <span className="brand">Sweety</span>
          <nav>
            <NavLink to="/" end>Readings</NavLink>
            <NavLink to="/reports">Reports</NavLink>
          </nav>
          <span className="user-name">{user.name}</span>
          <button className="button-plain" onClick={onLogout}>Log out</button>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
