import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import AppLayout from './layouts/AppLayout';
import { Dashboard, Clubs, Study, Mentors, Support, Feedback } from './pages/Student';
import Admin from './pages/Admin';

function Guard({ role, children }) {
  const { user, ready } = useAuth();
  if (!ready) return <p className="center muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/app" replace />;
  return children;
}
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Auth mode="login" />} />
      <Route path="/admin-login" element={<Auth mode="admin" />} />
      <Route path="/register" element={<Auth mode="register" />} />
      <Route path="/app" element={<Guard><AppLayout /></Guard>}>
        <Route index element={<Dashboard />} />
        <Route path="clubs" element={<Clubs />} />
        <Route path="study" element={<Study />} />
        <Route path="mentors" element={<Mentors />} />
        <Route path="support" element={<Support />} />
        <Route path="feedback" element={<Feedback />} />
        <Route path="admin" element={<Guard role="admin"><Admin /></Guard>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
