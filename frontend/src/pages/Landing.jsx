import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
const feats = [['🎓', 'A dashboard that knows your semester', 'See your clubs, study groups, mentor chats and campus alerts the moment you sign in.', 'wide lavbg'], ['🎭', 'Clubs and communities', 'Browse by interest, then join in one tap.'], ['📚', 'Study partner finder', 'Match by subject, goal and study style.'], ['🧭', 'Peer mentorship', 'Ask seniors who walked your path.'], ['🩺', 'Support directory', 'Academic, medical and counselling help with timings and contacts.'], ['🔒', 'Anonymous feedback', 'Share concerns without your name attached.'], ['🛠️', 'Admin tools that keep it healthy', 'Admins manage users, resources and feedback from one dashboard.', 'wide lavbg']];
export default function Landing() {
  const { login, user } = useAuth(), nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const go = id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  const submit = async e => { e.preventDefault(); setBusy(true); setErr(''); try { await login(f.email, f.password); nav('/app'); } catch (x) { setErr(x.message); } setBusy(false); };
  return (
    <div>
      <header className="topbar"><div className="wrap row between">
        <div className="brand"><span className="logo">∞</span>CampusConnect</div>
        <nav className="row gap tabs"><a onClick={() => go('features')}>Features</a><a onClick={() => go('try')}>Try the app</a><Link to="/login">Sign in</Link></nav>
        <Link className="btn sm" to="/register">Join now</Link>
      </div></header>
      <section className="wrap hero">
        <div>
          <h1>Find your people on <span className="hl">campus</span>.</h1>
          <p className="lead">Clubs, study partners, senior mentors and support services, all in one place. And a safe way to speak up when you need to.</p>
          <div className="row gap"><Link className="btn" to="/register">Create your account</Link><button className="btn ghost" onClick={() => user ? nav('/app') : go('try')}>Explore the app</button></div>
          <form className="card mini" onSubmit={submit}>
            <div className="row gap"><input type="email" placeholder="College email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /><input type="password" placeholder="Password" required value={f.password} onChange={e => setF({ ...f, password: e.target.value })} /></div>
            {err && <p className="err">{err}</p>}<button className="btn sm" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          </form>
        </div>
        <div className="floats">
          <div className="fc c1"><Badge c="lav">Club</Badge><b>Robotics Society</b><small>Open build night, Friday 6 PM</small></div>
          <div className="fc c2"><Badge c="grn">Study partner</Badge><b>DSA revision, 2 seats left</b><small>Evenings, library group room</small></div>
          <div className="fc c3 yel"><Badge c="dark">Mentor</Badge><b>"Ask me about placements."</b><small>Final-year CSE, 4 slots this week</small></div>
          <div className="fc c4"><Badge c="pink">Anonymous</Badge><b>Lab timings are too short</b><small>Posted without a name, 18 students agree</small></div>
        </div>
      </section>
      <section id="features" className="wrap"><h2>Everything a student needs, one login away</h2><p className="muted">No more hunting through notice boards, group chats and spreadsheets.</p>
        <div className="grid3">{feats.map(([i, t, d, c]) => <div key={t} className={'card feat ' + (c || '')}><div className="ico">{i}</div><h3>{t}</h3><p>{d}</p></div>)}</div></section>
      <section id="try" className="wrap"><h2>Take it for a spin</h2><p className="muted">Sign in with a student account, or use the demo accounts from the seed script.</p>
        <div className="row gap"><Link className="btn" to="/login">Student sign in</Link><Link className="btn ghost" to="/admin-login">Admin sign in</Link></div></section>
      <footer className="wrap muted foot">Supports SDG 3 (Good Health), SDG 4 (Quality Education) and SDG 10 (Reduced Inequalities).</footer>
    </div>
  );
}
import { Badge } from '../components/UI';
