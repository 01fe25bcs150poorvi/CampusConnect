
// ==========================================
// IMPORTS
// ==========================================

import {
  NavLink,
  Outlet,
  useNavigate
} from 'react-router-dom';

import { useAuth } from '../context/AuthContext';


// ==========================================
// STUDENT NAVIGATION LINKS
// ==========================================

const links = [
  ['/app', '🏠', 'Dashboard'],
  ['/app/clubs', '🎭', 'Clubs'],
  ['/app/study', '📚', 'Study partners'],
  ['/app/mentors', '🧭', 'Mentors'],
  ['/app/support', '🩺', 'Support'],
  ['/app/feedback', '🔒', 'Feedback']
];


// ==========================================
// APPLICATION LAYOUT
// ==========================================

export default function AppLayout() {

  // ----------------------------------------
  // AUTHENTICATION AND NAVIGATION
  // ----------------------------------------

  const { user, logout } = useAuth();
  const navigate = useNavigate();


  // ----------------------------------------
  // LOGOUT HANDLER
  // ----------------------------------------

  const handleLogout = () => {
    logout();
    navigate('/');
  };


  // ----------------------------------------
  // SIDEBAR AND MAIN CONTENT
  // ----------------------------------------

  return (
    <div className="shell">

      {/* SIDEBAR */}

      <aside className="side">

        {/* BRAND NAME */}

        <div className="brand">
          <span className="logo">∞</span>
          CampusConnect
        </div>


        {/* NAVIGATION LINKS */}

        {links.map(([to, icon, title]) => (
          <NavLink
            key={to}
            end={to === '/app'}
            to={to}
            className="navlink"
          >
            {icon} {title}
          </NavLink>
        ))}


        {/* ADMIN DASHBOARD */}

        <hr />

        {user?.role === 'admin' && (
          <NavLink
            to="/app/admin"
            className="navlink"
          >
            🛠️ Admin
          </NavLink>
        )}


        {/* LOGOUT BUTTON */}

        <button
          className="navlink ghostbtn"
          onClick={handleLogout}
        >
          Log out
        </button>

      </aside>


      {/* MAIN PAGE CONTENT */}

      <main className="main">
        <Outlet />
      </main>

    </div>
  );
}
