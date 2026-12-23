
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Pages
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import ClubDashboard from './pages/Club';
import MentorDashboard from './pages/Mentor';
import AppLayout from './layouts/AppLayout';

import {
  Dashboard,
  Clubs,
  Study,
  Mentors,
  Support,
  Feedback,
  Profile
} from './pages/Student';

import Admin from './pages/Admin';

// ==========================================
// ROLE-BASED HOME ROUTES
// ==========================================

const getHomeRoute = (role) => {
  switch (role) {
    case 'student':
      return '/app';
    case 'club':
      return '/app/club';
    case 'mentor':
      return '/app/mentor';
    case 'admin':
      return '/app/admin';
    default:
      return '/login';
  }
};

// ==========================================
// ROUTE PROTECTION
// ==========================================

function Guard({ role, children }) {
  const { user, ready } = useAuth();

  if (!ready) {
    return <p className="muted">Loading...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (role && user.role !== role) {
    return <Navigate to={getHomeRoute(user.role)} replace />;
  }

  return children;
}

// ==========================================
// MAIN APP
// ==========================================

export default function App() {
  return (
    <Routes>

      {/* Landing Page */}
      <Route path="/" element={<Landing />} />

      {/* Login Portals */}
      <Route path="/login" element={<Auth mode="login" />} />
      <Route path="/register" element={<Auth mode="register" />} />
      <Route path="/club-login" element={<Auth mode="club" />} />
      <Route path="/mentor-login" element={<Auth mode="mentor" />} />
      <Route path="/admin-login" element={<Auth mode="admin" />} />

      {/* Student Dashboard */}
      <Route
        path="/app"
        element={
          <Guard role="student">
            <AppLayout />
          </Guard>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="clubs" element={<Clubs />} />
        <Route path="study" element={<Study />} />
        <Route path="mentors" element={<Mentors />} />
        <Route path="support" element={<Support />} />
        <Route path="feedback" element={<Feedback />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      {/* Club Representative Dashboard */}
      <Route
        path="/app/club"
        element={
          <Guard role="club">
            <AppLayout />
          </Guard>
        }
      >
        <Route index element={<ClubDashboard />} />
      </Route>

      {/* Mentor Dashboard */}
      <Route
        path="/app/mentor"
        element={
          <Guard role="mentor">
            <AppLayout />
          </Guard>
        }
      >
        <Route index element={<MentorDashboard />} />
      </Route>

      {/* Admin Dashboard */}
      <Route
        path="/app/admin"
        element={
          <Guard role="admin">
            <AppLayout />
          </Guard>
        }
      >
        <Route index element={<Admin />} />
      </Route>

      {/* Unknown Routes */}
      <Route path="*" element={<Navigate to="/" replace />} />

    </Routes>
  );
}
