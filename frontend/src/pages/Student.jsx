
import { useState } from 'react';
import useApi from '../hooks/useApi';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Status, Badge, Stat } from '../components/UI';

// ==========================================
// SHARED STATUS AND ACTION HELPERS
// ==========================================

const tone = {
  club: 'lav',
  study: 'grn',
  mentor: 'yel',
  info: 'lav'
};

const stc = {
  pending: 'yel',
  accepted: 'grn',
  rejected: 'pink'
};

function useAct(reload) {
  const [msg, setMsg] = useState('');

  const run = async (fn, successMessage) => {
    setMsg('');

    try {
      await fn();

      if (successMessage) {
        setMsg(successMessage);
      }

      if (reload) {
        reload();
      }
    } catch (error) {
      setMsg('⚠ ' + error.message);
    }
  };

  return [msg, run];
}

// ==========================================
// 1. STUDENT DASHBOARD
// ==========================================

export function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error } = useApi('/dashboard');

  const hour = new Date().getHours();

  const greeting =
    hour < 12
      ? 'Good morning'
      : hour < 17
        ? 'Good afternoon'
        : 'Good evening';

  return (
    <div>
      <h2>
        {greeting}, {user?.name?.split(' ')[0]}
      </h2>

      <p className="muted">
        Here is what is happening for you today.
      </p>

      <Status loading={loading} error={error} />

      {data && (
        <>
          <div className="stats">
            <Stat
              n={data.clubs}
              label="Clubs joined"
              c="lav"
            />

            <Stat
              n={data.partners}
              label="Study partners"
              c="grn"
            />

            <Stat
              n={data.mentors}
              label="Mentor connections"
              c="pink"
            />
          </div>

          <h3>Recent activity</h3>

          <Status
            empty={!data.notifications?.length}
            text="No activity yet. Join a club or send a study request."
          />

          {data.notifications?.map((notification) => (
            <div className="item" key={notification._id}>
              <div>
                <b>{notification.text}</b>

                <small>
                  {new Date(notification.createdAt).toLocaleString()}
                </small>
              </div>

              <Badge c={tone[notification.type] || 'lav'}>
                {notification.type}
              </Badge>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

// ==========================================
// 2. CLUBS AND COMMUNITIES
// ==========================================

export function Clubs() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');

  const { data, loading, error, reload } = useApi(
    `/clubs?search=${encodeURIComponent(search)}&category=${encodeURIComponent(category)}`
  );

  const [msg, run] = useAct(reload);

  return (
    <div>
      <h2>Clubs and communities</h2>

      <div className="row gap">
        <input
          placeholder="Search clubs"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">All categories</option>

          {['Technology', 'Arts', 'Sports', 'Academic', 'Social'].map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      {msg && <p className="err">{msg}</p>}

      <Status
        loading={loading}
        error={error}
        empty={data && !data.length}
        text="No clubs match your search."
      />

      <div className="grid2">
        {data?.map((club) => (
          <div className="card" key={club._id}>
            <Badge>{club.category}</Badge>

            <h3>{club.name}</h3>

            <p className="muted">{club.description}</p>

            <small>
              {club.meeting} · {club.members} members
            </small>

            <div>
              {club.requestStatus === 'pending' ? (
                <Badge c="yel">Application pending</Badge>
              ) : club.requestStatus === 'accepted' || club.joined ? (
                <Badge c="grn">Member</Badge>
              ) : club.requestStatus === 'rejected' ? (
                <Badge c="pink">Application rejected</Badge>
              ) : (
                <button
                  className="btn sm"
                  onClick={() =>
                    run(
                      () =>
                        api(`/clubs/${club._id}/join`, {
                          method: 'POST'
                        }),
                      'Club application submitted. Waiting for approval.'
                    )
                  }
                >
                  Apply to join
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==========================================
// 3. STUDY PARTNER FINDER
// ==========================================

export function Study() {
  const [subject, setSubject] = useState('');

  const {
    data,
    loading,
    error,
    reload
  } = useApi(
    '/study/profiles?subject=' + encodeURIComponent(subject)
  );

  const requests = useApi('/study/requests');
  const profile = useApi('/study/profile');

  const [msg, run] = useAct(() => {
    reload();
    requests.reload();
    profile.reload();
  });

  const [formData, setFormData] = useState(null);

  const form = formData || {
    subjects: (profile.data?.subjects || []).join(', '),
    goals: profile.data?.goals || '',
    availability: profile.data?.availability || '',
    style: profile.data?.style || ''
  };

  const updateField = (field) => (event) => {
    setFormData({
      ...form,
      [field]: event.target.value
    });
  };

  return (
    <div>
      <h2>Study partner finder</h2>

      {msg && <p className="err">{msg}</p>}

      <div className="card">
        <h3>Your study profile</h3>

        <input
          placeholder="Subjects, comma separated (DSA, DBMS)"
          value={form.subjects}
          onChange={updateField('subjects')}
        />

        <input
          placeholder="Study goal"
          value={form.goals}
          onChange={updateField('goals')}
        />

        <div className="row gap">
          <input
            placeholder="Availability (Evenings)"
            value={form.availability}
            onChange={updateField('availability')}
          />

          <input
            placeholder="Study style"
            value={form.style}
            onChange={updateField('style')}
          />
        </div>

        <button
          className="btn sm"
          onClick={() =>
            run(
              () =>
                api('/study/profile', {
                  method: 'PUT',
                  body: form
                }),
              'Profile saved successfully.'
            )
          }
        >
          Save profile
        </button>
      </div>

      <h3>Find study partners</h3>

      <input
        placeholder="Search by subject"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
      />

      <Status
        loading={loading}
        error={error}
        empty={data && !data.length}
        text="No study profiles found."
      />

      <div className="grid2">
        {data?.map((person) => (
          <div className="card" key={person._id}>
            <h3>{person.user.name}</h3>

            <small>
              {person.user.department} · Year {person.user.year}
            </small>

            <div>
              {person.subjects.map((item) => (
                <Badge key={item} c="grn">
                  {item}
                </Badge>
              ))}
            </div>

            <p className="muted">{person.goals}</p>

            <small>
              {person.availability}
              {person.style && ' · ' + person.style}
            </small>

            <div>
              {person.requestStatus ? (
                <Badge c={stc[person.requestStatus]}>
                  {person.requestStatus}
                </Badge>
              ) : (
                <button
                  className="btn sm"
                  onClick={() =>
                    run(
                      () =>
                        api('/study/requests', {
                          method: 'POST',
                          body: { to: person.user._id }
                        }),
                      'Study partner request sent.'
                    )
                  }
                >
                  Send request
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Requests
        title="Study partner requests"
        data={requests.data}
        who="from"
        to="to"
        path="/study/requests"
        run={run}
      />
    </div>
  );
}

// ==========================================
// 4. REQUEST MANAGEMENT
// ==========================================

function Requests({
  title,
  data,
  who,
  to,
  path,
  run
}) {
  if (!data) return null;

  return (
    <>
      <h3>{title}</h3>

      <Status
        empty={!data.incoming.length && !data.outgoing.length}
        text="No requests yet."
      />

      <h4>Incoming requests</h4>

      {data.incoming.map((request) => (
        <div className="item" key={request._id}>
          <div>
            <b>
              {request[who]?.name} wants to connect
            </b>

            {request.message && (
              <small>{request.message}</small>
            )}
          </div>

          {request.status === 'pending' ? (
            <div className="row gap">
              <button
                className="btn sm"
                onClick={() =>
                  run(() =>
                    api(`${path}/${request._id}`, {
                      method: 'PATCH',
                      body: { status: 'accepted' }
                    })
                  )
                }
              >
                Accept
              </button>

              <button
                className="btn sm ghost"
                onClick={() =>
                  run(() =>
                    api(`${path}/${request._id}`, {
                      method: 'PATCH',
                      body: { status: 'rejected' }
                    })
                  )
                }
              >
                Reject
              </button>
            </div>
          ) : (
            <Badge c={stc[request.status]}>
              {request.status}
            </Badge>
          )}
        </div>
      ))}

      <h4>Outgoing requests</h4>

      {data.outgoing.map((request) => (
        <div className="item" key={request._id}>
          <div>
            <b>You asked {request[to]?.name}</b>
          </div>

          <Badge c={stc[request.status]}>
            {request.status}
          </Badge>
        </div>
      ))}
    </>
  );
}

// ==========================================
// 5. PEER MENTORSHIP
// ==========================================

export function Mentors() {
  const [search, setSearch] = useState('');

  const {
    data,
    loading,
    error,
    reload
  } = useApi(
    '/mentors?search=' + encodeURIComponent(search)
  );

  const requests = useApi('/mentors/requests');
  const profile = useApi('/mentors/profile');

  const [msg, run] = useAct(() => {
    reload();
    requests.reload();
    profile.reload();
  });

  const [formData, setFormData] = useState(null);
  const [messages, setMessages] = useState({});

  const form = formData || {
    expertise: (profile.data?.expertise || []).join(', '),
    availability: profile.data?.availability || '',
    bio: profile.data?.bio || ''
  };

  const updateField = (field) => (event) => {
    setFormData({
      ...form,
      [field]: event.target.value
    });
  };

  return (
    <div>
      <h2>Peer mentorship</h2>

      {msg && <p className="err">{msg}</p>}

      <div className="card">
        <h3>Become a mentor</h3>

        <input
          placeholder="Expertise, comma separated"
          value={form.expertise}
          onChange={updateField('expertise')}
        />

        <input
          placeholder="Availability"
          value={form.availability}
          onChange={updateField('availability')}
        />

        <input
          placeholder="Short bio"
          value={form.bio}
          onChange={updateField('bio')}
        />

        <button
          className="btn sm"
          onClick={() =>
            run(
              () =>
                api('/mentors/profile', {
                  method: 'PUT',
                  body: form
                }),
              'Mentor profile saved.'
            )
          }
        >
          Save mentor profile
        </button>
      </div>

      <h3>Find a mentor</h3>

      <input
        placeholder="Search by expertise"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <Status
        loading={loading}
        error={error}
        empty={data && !data.length}
        text="No mentors found."
      />

      <div className="grid2">
        {data?.map((mentor) => (
          <div className="card" key={mentor._id}>
            <h3>{mentor.user.name}</h3>

            <small>
              {mentor.user.department} · Year {mentor.user.year}
            </small>

            <div>
              {mentor.expertise.map((item) => (
                <Badge key={item} c="yel">
                  {item}
                </Badge>
              ))}
            </div>

            <p className="muted">{mentor.bio}</p>

            <small>{mentor.availability}</small>

            {mentor.requestStatus ? (
              <div>
                <Badge c={stc[mentor.requestStatus]}>
                  {mentor.requestStatus}
                </Badge>
              </div>
            ) : (
              <>
                <input
                  placeholder="What do you need help with?"
                  value={messages[mentor._id] || ''}
                  onChange={(e) =>
                    setMessages({
                      ...messages,
                      [mentor._id]: e.target.value
                    })
                  }
                />

                <button
                  className="btn sm"
                  onClick={() =>
                    run(
                      () =>
                        api('/mentors/requests', {
                          method: 'POST',
                          body: {
                            mentor: mentor.user._id,
                            message: messages[mentor._id] || ''
                          }
                        }),
                      'Mentorship request sent.'
                    )
                  }
                >
                  Request mentorship
                </button>
              </>
            )}
          </div>
        ))}
      </div>

      <Requests
        title="Mentorship requests"
        data={requests.data}
        who="mentee"
        to="mentor"
        path="/mentors/requests"
        run={run}
      />
    </div>
  );
}

// ==========================================
// 6. SUPPORT DIRECTORY
// ==========================================

export function Support() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');

  const {
    data,
    loading,
    error
  } = useApi(
    `/support?search=${encodeURIComponent(search)}&category=${encodeURIComponent(category)}`
  );

  const categoryTone = {
    academic: 'lav',
    medical: 'grn',
    counselling: 'pink'
  };

  return (
    <div>
      <h2>Support directory</h2>

      <div className="row gap">
        <input
          placeholder="Search resources"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">All support</option>
          <option value="academic">Academic</option>
          <option value="medical">Medical</option>
          <option value="counselling">Counselling</option>
        </select>
      </div>

      <Status
        loading={loading}
        error={error}
        empty={data && !data.length}
        text="No resources found."
      />

      <div className="grid2">
        {data?.map((resource) => (
          <div className="card" key={resource._id}>
            <Badge c={categoryTone[resource.category] || 'lav'}>
              {resource.category}
            </Badge>

            <h3>{resource.title}</h3>

            <p className="muted">
              {resource.description}
            </p>

            <small>📞 {resource.contact}</small>
            <small>🕒 {resource.timings}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==========================================
// 7. ANONYMOUS FEEDBACK
// ==========================================

export function Feedback() {
  const [form, setForm] = useState({
    category: 'Facilities',
    message: ''
  });

  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);

  const submit = async (event) => {
    event.preventDefault();

    setMessage('');

    if (form.message.trim().length < 10) {
      setSuccess(false);
      setMessage('Write at least 10 characters.');
      return;
    }

    try {
      const result = await api('/feedback', {
        method: 'POST',
        body: form
      });

      setSuccess(true);
      setMessage(result.message);

      setForm({
        ...form,
        message: ''
      });
    } catch (error) {
      setSuccess(false);
      setMessage(error.message);
    }
  };

  return (
    <div>
      <h2>Anonymous feedback</h2>

      <p className="muted">
        Your name is never saved with feedback.
        Admins see only the category and message.
      </p>

      <form className="card" onSubmit={submit}>
        <select
          value={form.category}
          onChange={(e) =>
            setForm({
              ...form,
              category: e.target.value
            })
          }
        >
          {[
            'Academics',
            'Facilities',
            'Safety',
            'Mental health',
            'Other'
          ].map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <textarea
          rows="5"
          placeholder="What would you like to share?"
          value={form.message}
          onChange={(e) =>
            setForm({
              ...form,
              message: e.target.value
            })
          }
        />

        {message && (
          <p className={success ? 'okmsg' : 'err'}>
            {message}
          </p>
        )}

        <button className="btn sm" type="submit">
          Submit feedback
        </button>
      </form>
    </div>
  );
}
