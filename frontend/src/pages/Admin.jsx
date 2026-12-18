import { useState } from 'react';
import useApi from '../hooks/useApi';
import { api } from '../services/api';
import { Status, Badge, Stat } from '../components/UI';

export default function Admin() {
  const [tab, setTab] = useState('feedback');
  const stats = useApi('/admin/stats'), s = stats.data;
  return (<div><h2>Admin dashboard</h2><p className="muted">Manage people, communities and feedback.</p><Status loading={stats.loading} error={stats.error} />
    {s && <div className="stats four"><Stat n={s.students} label="Students" c="lav" /><Stat n={s.clubs} label="Active clubs" c="grn" /><Stat n={s.feedbackNew} label="Feedback to review" c="pink" /><Stat n={s.studyRequests + s.mentorshipRequests} label={`Study ${s.studyRequests} · Mentor ${s.mentorshipRequests}`} c="lav" /></div>}
    <div className="row gap">{['feedback', 'users', 'clubs', 'support'].map(t => <button key={t} className={'btn sm ' + (tab === t ? '' : 'ghost')} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
    {tab === 'feedback' && <FeedbackTab refresh={stats.reload} />}{tab === 'users' && <Users refresh={stats.reload} />}
    {tab === 'clubs' && <Manage key="c" path="/clubs" fields={[['name', 'Name'], ['category', 'Category'], ['description', 'Description'], ['meeting', 'Meeting time']]} title="name" refresh={stats.reload} />}
    {tab === 'support' && <Manage key="s" path="/support" fields={[['title', 'Title'], ['category', 'academic | medical | counselling'], ['description', 'Description'], ['contact', 'Contact'], ['timings', 'Timings']]} title="title" />}
  </div>);
}
function FeedbackTab({ refresh }) {
  const { data, loading, error, reload } = useApi('/feedback');
  const resolve = async id => { await api('/feedback/' + id, { method: 'PATCH' }); reload(); refresh(); };
  return (<><Status loading={loading} error={error} empty={data && !data.length} text="No feedback yet." />{data?.map(f => <div className="item" key={f._id}><div><b>{f.message}</b><small>{f.category} · {new Date(f.createdAt).toLocaleDateString()}</small></div>
    {f.status === 'new' ? <div className="row gap"><Badge c="yel">New</Badge><button className="btn sm ghost" onClick={() => resolve(f._id)}>Mark resolved</button></div> : <Badge c="grn">Resolved</Badge>}</div>)}</>);
}
function Users({ refresh }) {
  const { data, loading, error, reload } = useApi('/admin/users'), [msg, setMsg] = useState('');
  const del = async u => { if (!window.confirm('Delete ' + u.name + '?')) return; try { await api('/admin/users/' + u._id, { method: 'DELETE' }); reload(); refresh(); } catch (e) { setMsg(e.message); } };
  return (<><Status loading={loading} error={error} />{msg && <p className="err">{msg}</p>}{data?.map(u => <div className="item" key={u._id}><div><b>{u.name}</b><small>{u.email} · {u.role}</small></div><button className="btn sm ghost" onClick={() => del(u)}>Delete</button></div>)}</>);
}
function Manage({ path, fields, title, refresh }) {
  const { data, loading, error, reload } = useApi(path), [f, setF] = useState({}), [msg, setMsg] = useState('');
  const add = async e => { e.preventDefault(); setMsg(''); try { await api(path, { method: 'POST', body: f }); setF({}); reload(); refresh && refresh(); } catch (x) { setMsg(x.message); } };
  const del = async id => { await api(`${path}/${id}`, { method: 'DELETE' }); reload(); refresh && refresh(); };
  return (<><form className="card" onSubmit={add}>{fields.map(([k, p]) => <input key={k} placeholder={p} value={f[k] || ''} onChange={e => setF({ ...f, [k]: e.target.value })} />)}{msg && <p className="err">{msg}</p>}<button className="btn sm">Add</button></form>
    <Status loading={loading} error={error} empty={data && !data.length} />{data?.map(d => <div className="item" key={d._id}><b>{d[title]}</b><button className="btn sm ghost" onClick={() => del(d._id)}>Delete</button></div>)}</>);
}
