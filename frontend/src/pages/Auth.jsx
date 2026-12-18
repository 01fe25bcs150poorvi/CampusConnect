import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
export default function Auth({ mode }) {
  const { login, register } = useAuth(), nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', department: '', year: 1 }), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const submit = async e => {
    e.preventDefault(); setErr('');
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Enter a valid email');
    if (mode === 'register' && (f.name.trim().length < 2 || f.password.length < 8)) return setErr('Name is required and password needs 8+ characters');
    setBusy(true);
    try {
      const u = mode === 'register' ? await register({ ...f, year: +f.year }) : await login(f.email, f.password, mode === 'admin');
      nav(u.role === 'admin' ? '/app/admin' : '/app');
    } catch (x) { setErr(x.message); } setBusy(false);
  };
  const title = { login: 'Welcome back', admin: 'Admin sign in', register: 'Create your account' }[mode];
  return (
    <div className="center"><form className="card authbox" onSubmit={submit}>
      <Link to="/" className="brand"><span className="logo">∞</span>CampusConnect</Link><h2>{title}</h2>
      {mode === 'register' && <><input placeholder="Full name" value={f.name} onChange={set('name')} /><div className="row gap"><input placeholder="Department" value={f.department} onChange={set('department')} /><input type="number" min="1" max="6" value={f.year} onChange={set('year')} title="Year" /></div></>}
      <input type="email" placeholder="College email" value={f.email} onChange={set('email')} />
      <input type="password" placeholder="Password" value={f.password} onChange={set('password')} />
      {err && <p className="err">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Sign in'}</button>
      <p className="muted small">{mode === 'register' ? <>Have an account? <Link to="/login">Sign in</Link></> : <>New here? <Link to="/register">Join now</Link></>}</p>
    </form></div>
  );
}
