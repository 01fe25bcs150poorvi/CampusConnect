import { useState } from 'react';
import useApi from '../hooks/useApi';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Status, Badge, Stat } from '../components/UI';

const tone = { club: 'lav', study: 'grn', mentor: 'yel', info: 'lav' };
const stc = { pending: 'yel', accepted: 'grn', rejected: 'pink' };
function useAct(reload) {
  const [msg, setMsg] = useState('');
  const run = async (fn, ok) => { setMsg(''); try { await fn(); if (ok) setMsg(ok); reload && reload(); } catch (e) { setMsg('⚠ ' + e.message); } };
  return [msg, run];
}

export function Dashboard() {
  const { user } = useAuth(), { data, loading, error } = useApi('/dashboard');
  const h = new Date().getHours(), g = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  return (<div><h2>{g}, {user.name.split(' ')[0]}</h2><p className="muted">Here is what is happening for you today.</p>
    <Status loading={loading} error={error} />
    {data && <><div className="stats"><Stat n={data.clubs} label="Clubs joined" c="lav" /><Stat n={data.partners} label="Study partners" c="grn" /><Stat n={data.mentors} label="Mentor connections" c="pink" /></div>
      <h3>Recent activity</h3><Status empty={!data.notifications.length} text="No activity yet. Join a club or send a study request." />
      {data.notifications.map(n => <div className="item" key={n._id}><div><b>{n.text}</b><small>{new Date(n.createdAt).toLocaleString()}</small></div><Badge c={tone[n.type]}>{n.type}</Badge></div>)}</>}
  </div>);
}

export function Clubs() {
  const [q, setQ] = useState(''), [cat, setCat] = useState('');
  const { data, loading, error, reload } = useApi(`/clubs?search=${encodeURIComponent(q)}&category=${encodeURIComponent(cat)}`);
  const [msg, run] = useAct(reload);
  return (<div><h2>Clubs and communities</h2>
    <div className="row gap"><input placeholder="Search clubs" value={q} onChange={e => setQ(e.target.value)} /><select value={cat} onChange={e => setCat(e.target.value)}><option value="">All categories</option>{['Technology', 'Arts', 'Sports', 'Academic', 'Social'].map(c => <option key={c}>{c}</option>)}</select></div>
    {msg && <p className="err">{msg}</p>}<Status loading={loading} error={error} empty={data && !data.length} text="No clubs match your search." />
    <div className="grid2">{data?.map(c => <div className="card" key={c._id}><Badge>{c.category}</Badge><h3>{c.name}</h3><p className="muted">{c.description}</p><small>{c.meeting} · {c.members} members</small>
      <div><button className={'btn sm ' + (c.joined ? 'ghost' : '')} onClick={() => run(() => api(`/clubs/${c._id}/join`, { method: c.joined ? 'DELETE' : 'POST' }))}>{c.joined ? 'Leave club' : 'Join club'}</button></div></div>)}</div>
  </div>);
}

export function Study() {
  const [subject, setSubject] = useState('');
  const { data, loading, error, reload } = useApi('/study/profiles?subject=' + encodeURIComponent(subject));
  const reqs = useApi('/study/requests'), prof = useApi('/study/profile');
  const [msg, run] = useAct(() => { reload(); reqs.reload(); prof.reload(); });
  const [f, setF] = useState(null);
  const form = f || { subjects: (prof.data?.subjects || []).join(', '), goals: prof.data?.goals || '', availability: prof.data?.availability || '', style: prof.data?.style || '' };
  const set = k => e => setF({ ...form, [k]: e.target.value });
  return (<div><h2>Study partner finder</h2>{msg && <p className="err">{msg}</p>}
    <div className="card"><h3>Your study profile</h3>
      <input placeholder="Subjects, comma separated (DSA, DBMS)" value={form.subjects} onChange={set('subjects')} />
      <input placeholder="Study goal" value={form.goals} onChange={set('goals')} /><div className="row gap"><input placeholder="Availability (Evenings)" value={form.availability} onChange={set('availability')} /><input placeholder="Study style" value={form.style} onChange={set('style')} /></div>
      <button className="btn sm" onClick={() => run(() => api('/study/profile', { method: 'PUT', body: form }), 'Profile saved')}>Save profile</button></div>
    <h3>Find partners</h3><input placeholder="Search by subject" value={subject} onChange={e => setSubject(e.target.value)} />
    <Status loading={loading} error={error} empty={data && !data.length} text="No study profiles found." />
    <div className="grid2">{data?.map(p => <div className="card" key={p._id}><h3>{p.user.name}</h3><small>{p.user.department} · Year {p.user.year}</small><div>{p.subjects.map(s => <Badge key={s} c="grn">{s}</Badge>)}</div><p className="muted">{p.goals}</p><small>{p.availability} {p.style && '· ' + p.style}</small>
      <div>{p.requestStatus ? <Badge c={stc[p.requestStatus]}>{p.requestStatus}</Badge> : <button className="btn sm" onClick={() => run(() => api('/study/requests', { method: 'POST', body: { to: p.user._id } }), 'Request sent')}>Connect</button>}</div></div>)}</div>
    <Requests title="Study requests" data={reqs.data} who="from" to="to" path="/study/requests" run={run} />
  </div>);
}

function Requests({ title, data, who, to, path, run }) {
  if (!data) return null;
  return (<><h3>{title}</h3><Status empty={!data.incoming.length && !data.outgoing.length} text="No requests yet." />
    {data.incoming.map(r => <div className="item" key={r._id}><div><b>{r[who].name} wants to connect</b>{r.message && <small>{r.message}</small>}</div>
      {r.status === 'pending' ? <div className="row gap"><button className="btn sm" onClick={() => run(() => api(`${path}/${r._id}`, { method: 'PATCH', body: { status: 'accepted' } }))}>Accept</button><button className="btn sm ghost" onClick={() => run(() => api(`${path}/${r._id}`, { method: 'PATCH', body: { status: 'rejected' } }))}>Reject</button></div> : <Badge c={stc[r.status]}>{r.status}</Badge>}</div>)}
    {data.outgoing.map(r => <div className="item" key={r._id}><div><b>You asked {r[to].name}</b></div><Badge c={stc[r.status]}>{r.status}</Badge></div>)}</>);
}

export function Mentors() {
  const [search, setSearch] = useState('');
  const { data, loading, error, reload } = useApi('/mentors?search=' + encodeURIComponent(search));
  const reqs = useApi('/mentors/requests'), prof = useApi('/mentors/profile');
  const [msg, run] = useAct(() => { reload(); reqs.reload(); prof.reload(); });
  const [f, setF] = useState(null), [ask, setAsk] = useState({});
  const form = f || { expertise: (prof.data?.expertise || []).join(', '), availability: prof.data?.availability || '', bio: prof.data?.bio || '' };
  const set = k => e => setF({ ...form, [k]: e.target.value });
  return (<div><h2>Peer mentorship</h2>{msg && <p className="err">{msg}</p>}
    <div className="card"><h3>Become a mentor</h3><input placeholder="Expertise, comma separated" value={form.expertise} onChange={set('expertise')} /><input placeholder="Availability" value={form.availability} onChange={set('availability')} /><input placeholder="Short bio" value={form.bio} onChange={set('bio')} />
      <button className="btn sm" onClick={() => run(() => api('/mentors/profile', { method: 'PUT', body: form }), 'Mentor profile saved')}>Save mentor profile</button></div>
    <h3>Find a mentor</h3><input placeholder="Search by expertise" value={search} onChange={e => setSearch(e.target.value)} />
    <Status loading={loading} error={error} empty={data && !data.length} text="No mentors found." />
    <div className="grid2">{data?.map(m => <div className="card" key={m._id}><h3>{m.user.name}</h3><small>{m.user.department} · Year {m.user.year}</small><div>{m.expertise.map(s => <Badge key={s} c="yel">{s}</Badge>)}</div><p className="muted">{m.bio}</p><small>{m.availability}</small>
      {m.requestStatus ? <div><Badge c={stc[m.requestStatus]}>{m.requestStatus}</Badge></div> : <><input placeholder="What do you need help with?" value={ask[m._id] || ''} onChange={e => setAsk({ ...ask, [m._id]: e.target.value })} /><button className="btn sm" onClick={() => run(() => api('/mentors/requests', { method: 'POST', body: { mentor: m.user._id, message: ask[m._id] } }), 'Request sent')}>Request mentorship</button></>}</div>)}</div>
    <Requests title="Mentorship requests" data={reqs.data} who="mentee" to="mentor" path="/mentors/requests" run={run} />
  </div>);
}

export function Support() {
  const [q, setQ] = useState(''), [cat, setCat] = useState('');
  const { data, loading, error } = useApi(`/support?search=${encodeURIComponent(q)}&category=${cat}`);
  const c = { academic: 'lav', medical: 'grn', counselling: 'pink' };
  return (<div><h2>Support directory</h2><div className="row gap"><input placeholder="Search resources" value={q} onChange={e => setQ(e.target.value)} /><select value={cat} onChange={e => setCat(e.target.value)}><option value="">All support</option><option value="academic">Academic</option><option value="medical">Medical</option><option value="counselling">Counselling</option></select></div>
    <Status loading={loading} error={error} empty={data && !data.length} text="No resources found." />
    <div className="grid2">{data?.map(r => <div className="card" key={r._id}><Badge c={c[r.category]}>{r.category}</Badge><h3>{r.title}</h3><p className="muted">{r.description}</p><small>📞 {r.contact}</small><small>🕒 {r.timings}</small></div>)}</div></div>);
}

export function Feedback() {
  const [f, setF] = useState({ category: 'Facilities', message: '' }), [msg, setMsg] = useState(''), [ok, setOk] = useState(false);
  const submit = async e => { e.preventDefault(); setMsg(''); if (f.message.trim().length < 10) return setMsg('Write at least 10 characters'); try { const d = await api('/feedback', { method: 'POST', body: f }); setOk(true); setMsg(d.message); setF({ ...f, message: '' }); } catch (x) { setOk(false); setMsg(x.message); } };
  return (<div><h2>Anonymous feedback</h2><p className="muted">Your name is never saved with feedback. Admins see only the category and message.</p>
    <form className="card" onSubmit={submit}><select value={f.category} onChange={e => setF({ ...f, category: e.target.value })}>{['Academics', 'Facilities', 'Safety', 'Mental health', 'Other'].map(c => <option key={c}>{c}</option>)}</select>
      <textarea rows="5" placeholder="What would you like to share?" value={f.message} onChange={e => setF({ ...f, message: e.target.value })} />{msg && <p className={ok ? 'okmsg' : 'err'}>{msg}</p>}<button className="btn sm">Submit feedback</button></form></div>);
}
