
import { useState } from 'react';

import useApi from '../hooks/useApi';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

import {
  Status,
  Badge,
  Stat
} from '../components/UI';

// ==========================================
// ADMIN DASHBOARD
// ==========================================

export default function Admin() {
  const [tab, setTab] = useState('feedback');

  const stats = useApi('/admin/stats');
  const s = stats.data;

  const pendingClub = s?.pendingClubRequests ?? 0;
  const pendingStudy = s?.pendingStudyRequests ?? 0;
  const pendingMentorship = s?.pendingMentorshipRequests ?? 0;

  return (
    <div>
      <h2>Admin dashboard</h2>

      <p className="muted">
        Manage students, staff, clubs, support resources and feedback.
      </p>

      <Status loading={stats.loading} error={stats.error} />

      {s && (
        <div className="stats four">
          <Stat n={s.students ?? 0} label={`Students (${s.clubRepresentatives ?? 0} reps · ${s.mentors ?? 0} mentors)`} c="lav" />
          <Stat n={s.clubs ?? 0} label="Active clubs" c="grn" />
          <Stat n={s.feedbackNew ?? 0} label="Feedback to review" c="yel" />
          <Stat
            n={pendingClub + pendingStudy + pendingMentorship}
            label={`Clubs ${pendingClub} · Study ${pendingStudy} · Mentor ${pendingMentorship}`}
            c="lav"
          />
        </div>
      )}

      <div className="row gap wrap section-gap">
        {['feedback', 'users', 'clubs', 'support'].map(t => (
          <button
            key={t}
            className={'btn sm ' + (tab === t ? '' : 'ghost')}
            onClick={() => setTab(t)}
          >
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'feedback' && (
        <FeedbackTab refresh={stats.reload} />
      )}

      {tab === 'users' && (
        <Users refresh={stats.reload} />
      )}

      {tab === 'clubs' && (
        <Manage
          key="clubs"
          path="/clubs"
          fields={[
            ['name', 'Club name'],
            ['category', 'Category'],
            ['description', 'Description'],
            ['meeting', 'Meeting time']
          ]}
          title="name"
          refresh={stats.reload}
          isClub
        />
      )}

      {tab === 'support' && (
        <Manage
          key="support"
          path="/support"
          fields={[
            ['title', 'Title'],
            ['category', 'academic | medical | counselling'],
            ['description', 'Description'],
            ['contact', 'Contact'],
            ['timings', 'Timings']
          ]}
          title="title"
        />
      )}
    </div>
  );
}

// ==========================================
// FEEDBACK MANAGEMENT
// ==========================================

function FeedbackTab({ refresh }) {
  const { data, loading, error, reload } = useApi('/feedback');
  const [msg, setMsg] = useState('');

  const resolve = async id => {
    try {
      setMsg('');

      await api('/feedback/' + id, {
        method: 'PATCH'
      });

      reload();
      refresh();
    } catch (e) {
      setMsg(e.message);
    }
  };

  return (
    <>
      <Status
        loading={loading}
        error={error}
        empty={data && !data.length}
        text="No feedback yet."
      />

      {msg && <p className="err">{msg}</p>}

      {data?.map(f => (
        <div className="item" key={f._id}>
          <div>
            <b>{f.message}</b>
            <small>
              {f.category} · {new Date(f.createdAt).toLocaleDateString()}
            </small>
          </div>

          {f.status === 'new' ? (
            <div className="row gap">
              <Badge c="yel">New</Badge>
              <button
                className="btn sm ghost"
                onClick={() => resolve(f._id)}
              >
                Mark resolved
              </button>
            </div>
          ) : (
            <Badge c="grn">Resolved</Badge>
          )}
        </div>
      ))}
    </>
  );
}

// ==========================================
// USER MANAGEMENT AND STAFF CREATION
// ==========================================

const roleTone = {
  admin: 'dark',
  club: 'grn',
  mentor: 'yel',
  student: 'lav'
};

function Users({ refresh }) {
  const { user: currentUser } = useAuth();
  const { data, loading, error, reload } = useApi('/admin/users');

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'club',
    department: ''
  });

  const [msg, setMsg] = useState('');
  const [success, setSuccess] = useState('');

  const updateField = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const createStaff = async e => {
    e.preventDefault();
    setMsg('');
    setSuccess('');

    try {
      await api('/admin/users', {
        method: 'POST',
        body: form
      });

      setForm({
        name: '',
        email: '',
        password: '',
        role: 'club',
        department: ''
      });

      setSuccess('Staff account created successfully.');

      reload();
      refresh();
    } catch (e) {
      setMsg(e.message);
    }
  };

  const toggleActive = async u => {
    try {
      setMsg('');
      setSuccess('');

      await api('/admin/users/' + u._id, {
        method: 'PATCH',
        body: { isActive: u.isActive === false }
      });

      setSuccess(`${u.name} updated.`);
      reload();
      refresh();
    } catch (e) {
      setMsg(e.message);
    }
  };

  const del = async u => {
    if (!window.confirm(`Delete ${u.name}?`)) return;

    try {
      setMsg('');
      setSuccess('');

      await api('/admin/users/' + u._id, {
        method: 'DELETE'
      });

      reload();
      refresh();
    } catch (e) {
      setMsg(e.message);
    }
  };

  return (
    <>
      <h3>Create staff account</h3>

      <p className="muted">
        Create login accounts for club representatives and mentors.
      </p>

      <form className="card" onSubmit={createStaff}>
        <input
          placeholder="Full name"
          value={form.name}
          required
          onChange={e => updateField('name', e.target.value)}
        />

        <input
          type="email"
          placeholder="Email address"
          value={form.email}
          required
          onChange={e => updateField('email', e.target.value)}
        />

        <input
          type="password"
          placeholder="Temporary password (minimum 8 characters)"
          value={form.password}
          minLength={8}
          required
          onChange={e => updateField('password', e.target.value)}
        />

        <input
          placeholder="Department"
          value={form.department}
          onChange={e => updateField('department', e.target.value)}
        />

        <select
          value={form.role}
          onChange={e => updateField('role', e.target.value)}
        >
          <option value="club">Club representative</option>
          <option value="mentor">Mentor</option>
        </select>

        {msg && <p className="err">{msg}</p>}
        {success && <p className="okmsg">{success}</p>}

        <button className="btn sm" type="submit">
          Create staff account
        </button>
      </form>

      <h3 className="section-title">Registered users</h3>

      <Status
        loading={loading}
        error={error}
        empty={data && !data.length}
        text="No users found."
      />

      {data?.map(u => {
        const isSelf = currentUser?.id === u._id;
        return (
          <div className="item" key={u._id}>
            <div>
              <b>{u.name}</b>{' '}
              <Badge c={roleTone[u.role] || 'lav'}>{u.role}</Badge>
              {u.isActive === false && <Badge c="pink">Disabled</Badge>}
              <small>
                {u.email}
                {u.department ? ` · ${u.department}` : ''}
                {u.year ? ` · Year ${u.year}` : ''}
              </small>
            </div>

            {!isSelf && (
              <div className="row gap">
                <button
                  className="btn sm ghost"
                  onClick={() => toggleActive(u)}
                >
                  {u.isActive === false ? 'Enable' : 'Disable'}
                </button>
                <button
                  className="btn sm ghost"
                  onClick={() => del(u)}
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}

// ==========================================
// CLUB AND SUPPORT RESOURCE MANAGEMENT
// ==========================================

function Manage({
  path,
  fields,
  title,
  refresh,
  isClub = false
}) {
  const {
    data,
    loading,
    error,
    reload
  } = useApi(path);

  const staff = useApi('/admin/users');

  const [f, setF] = useState({});
  const [msg, setMsg] = useState('');
  const [success, setSuccess] = useState('');

  const representatives = (staff.data || []).filter(
    u => u.role === 'club' && u.isActive !== false
  );

  const add = async e => {
    e.preventDefault();
    setMsg('');
    setSuccess('');

    try {
      const payload = isClub
        ? { ...f, representative: f.representative || null }
        : f;

      await api(path, {
        method: 'POST',
        body: payload
      });

      setF({});
      setSuccess('Added successfully.');

      reload();

      if (refresh) refresh();
    } catch (e) {
      setMsg(e.message);
    }
  };

  const assignRep = async (clubId, representative) => {
    setMsg('');
    setSuccess('');

    try {
      await api(`${path}/${clubId}`, {
        method: 'PATCH',
        body: { representative: representative || null }
      });

      setSuccess('Club representative updated.');
      reload();
      if (refresh) refresh();
    } catch (e) {
      setMsg(e.message);
    }
  };

  const del = async id => {
    if (!window.confirm('Are you sure you want to delete this record?')) {
      return;
    }

    try {
      setMsg('');
      setSuccess('');

      await api(`${path}/${id}`, {
        method: 'DELETE'
      });

      reload();

      if (refresh) refresh();
    } catch (e) {
      setMsg(e.message);
    }
  };

  return (
    <>
      <h3>{isClub ? 'Add a club' : 'Add support resource'}</h3>

      <form className="card" onSubmit={add}>
        {fields.map(([key, placeholder]) => (
          <input
            key={key}
            placeholder={placeholder}
            value={f[key] || ''}
            required={key === 'name' || key === 'title' || key === 'category' || key === 'description' || key === 'contact'}
            onChange={e => {
              setF(prev => ({
                ...prev,
                [key]: e.target.value
              }));
            }}
          />
        ))}

        {isClub && (
          <>
            <label>Assign club representative</label>

            <select
              value={f.representative || ''}
              onChange={e => {
                setF(prev => ({
                  ...prev,
                  representative: e.target.value
                }));
              }}
            >
              <option value="">Select representative (optional)</option>

              {representatives.map(u => (
                <option key={u._id} value={u._id}>
                  {u.name} — {u.email}
                </option>
              ))}
            </select>

            {staff.loading && (
              <small className="muted">Loading representatives...</small>
            )}

            {!staff.loading && representatives.length === 0 && (
              <small className="muted">
                No representative accounts yet. Create one in the Users tab.
              </small>
            )}
          </>
        )}

        {msg && <p className="err">{msg}</p>}
        {success && <p className="okmsg">{success}</p>}

        <button className="btn sm" type="submit">
          Add
        </button>
      </form>

      <h3 className="section-title">Existing {isClub ? 'clubs' : 'resources'}</h3>

      <Status
        loading={loading}
        error={error}
        empty={data && !data.length}
        text="No records found."
      />

      {data?.map(d => (
        <div className="item" key={d._id}>
          <div style={{ flex: 1 }}>
            <b>{d[title]}</b>
            {d.category && (
              <> <Badge c="lav">{d.category}</Badge></>
            )}
            {isClub ? (
              <small>
                {d.meeting || 'Schedule TBA'} · {d.members ?? 0} members
              </small>
            ) : (
              <small>
                {d.contact}{d.timings ? ` · ${d.timings}` : ''}
              </small>
            )}
          </div>

          <div className="row gap">
            {isClub && (
              <select
                style={{ width: 220, margin: 0 }}
                value={d.representative || ''}
                onChange={e => assignRep(d._id, e.target.value)}
                aria-label={`Assign representative for ${d.name}`}
              >
                <option value="">Not assigned</option>
                {representatives.map(u => (
                  <option key={u._id} value={u._id}>
                    {u.name}
                  </option>
                ))}
              </select>
            )}

            <button
              className="btn sm ghost"
              onClick={() => del(d._id)}
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </>
  );
}
