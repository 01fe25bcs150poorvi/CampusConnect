import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
const links = [['/app', '🏠', 'Dashboard'], ['/app/clubs', '🎭', 'Clubs'], ['/app/study', '📚', 'Study partners'], ['/app/mentors', '🧭', 'Mentors'], ['/app/support', '🩺', 'Support'], ['/app/feedback', '🔒', 'Feedback']];
export default function AppLayout() {
  const { user, logout } = useAuth(), nav = useNavigate();
  return (
    <div className="shell">
      <aside className="side">
        <div className="brand"><span className="logo">∞</span>CampusConnect</div>
        {links.map(([to, i, t]) => <NavLink key={to} end={to === '/app'} to={to} className="navlink">{i} {t}</NavLink>)}
        <hr />
        {user.role === 'admin' && <NavLink to="/app/admin" className="navlink">🛠️ Admin</NavLink>}
        <button className="navlink ghostbtn" onClick={() => { logout(); nav('/'); }}>Log out</button>
      </aside>
      <main className="main"><Outlet /></main>
    </div>
  );
}
