
// ==========================================
// IMPORTS
// ==========================================

import {
  NavLink,
  Outlet,
  useNavigate
} from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { Badge } from '../components/UI';


// ==========================================
// ROLE-BASED NAVIGATION LINKS
// ==========================================

const studentLinks = [
  ['/app', '🏠', 'Dashboard'],
  ['/app/clubs', '🎭', 'Clubs'],
  ['/app/study', '📚', 'Study partners'],
  ['/app/mentors', '🧭', 'Mentors'],
  ['/app/support', '🩺', 'Support'],
  ['/app/feedback', '🔒', 'Feedback'],
  ['/app/profile', '👤', 'Profile']
];

const linksByRole = {
  student: studentLinks,
  club: [
    ['/app/club', '🎭', 'Club dashboard']
  ],
  mentor: [
    ['/app/mentor', '🧭', 'Mentor dashboard']
  ],
  admin: [
    ['/app/admin', '🛠️', 'Admin dashboard']
  ]
};

const roleLabel = {
  student: 'Student',
  club: 'Club representative',
  mentor: 'Mentor',
  admin: 'Administrator'
};


// ==========================================
// APPLICATION LAYOUT
// ==========================================

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const links = linksByRole[user?.role] || studentLinks;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <span className="logo">∞</span>
          CampusConnect
        </div>

        {links.map(([to, icon, title]) => (
          <NavLink
            key={to}
            end={to === '/app' || to === '/app/club' || to === '/app/mentor' || to === '/app/admin'}
            to={to}
            className="navlink"
          >
            {icon} {title}
          </NavLink>
        ))}

        <hr />

        {user && (
          <div className="side-user">
            <b>{user.name}</b>
            <Badge c={user.role === 'admin' ? 'dark' : user.role === 'mentor' ? 'yel' : user.role === 'club' ? 'grn' : 'lav'}>
              {roleLabel[user.role] || user.role}
            </Badge>
          </div>
        )}

        <button
          className="navlink ghostbtn"
          onClick={handleLogout}
        >
          Log out
        </button>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
