import { useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import EditorPage from './pages/EditorPage';
import { ensureDemoUser, getCurrentUser, logoutUser } from './utils/storage';

export default function App() {
  const [user, setUser] = useState(() => getCurrentUser());

  useEffect(() => {
    ensureDemoUser();
  }, []);

  const handleLogout = () => {
    logoutUser();
    setUser(null);
  };

  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<HomePage user={user} onLogout={handleLogout} />} />
        <Route
          path="/login"
          element={
            user ? <Navigate to="/dashboard" replace /> : <LoginPage onAuthSuccess={setUser} />
          }
        />
        <Route
          path="/signup"
          element={
            user ? <Navigate to="/dashboard" replace /> : <SignupPage onAuthSuccess={setUser} />
          }
        />
        <Route
          path="/dashboard"
          element={<DashboardPage user={user} onLogout={handleLogout} />}
        />
        <Route path="/editor" element={<EditorPage user={user} />} />
        <Route path="/editor/:designId" element={<EditorPage user={user} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
