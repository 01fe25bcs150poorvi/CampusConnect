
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
  const [notice, setNotice] = useState(null);

  const run = async (fn, successMessage) => {
    setNotice(null);

    try {
      await fn();

      if (successMessage) {
        setNotice({ ok: true, text: successMessage });
      }

      if (reload) {
        reload();
      }
    } catch (error) {
      setNotice({ ok: false, text: error.message });
    }
  };

  const render = () =>
    notice ? (
      <p className={notice.ok ? 'okmsg' : 'err'}>
        {notice.ok ? notice.text : '⚠ ' + notice.text}
      </p>
    ) : null;

  return [render, run];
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

const CLUB_CATEGORIES = [
  'Technology',
  'Artificial Intelligence',
  'Robotics',
  'Arts and Creativity',
  'Literature',
  'Entrepreneurship',
  'Sports',
  'Arts',
  'Academic',
  'Social'
];

export function Clubs() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');

  const { data, loading, error, reload } = useApi(
    `/clubs?search=${encodeURIComponent(search)}&category=${encodeURIComponent(category)}`
  );

  const [renderMsg, run] = useAct(reload);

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

          {CLUB_CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      {renderMsg()}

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
              {club.meeting || 'Schedule TBA'} · {club.members} members
            </small>

            <div>
              {club.requestStatus === 'pending' ? (
                <Badge c="yel">Application pending</Badge>
              ) : club.requestStatus === 'accepted' || club.joined ? (
                <Badge c="grn">Member</Badge>
              ) : club.requestStatus === 'rejected' ? (
                <>
                  <Badge c="pink">Application rejected</Badge>
                  <button
                    className="btn sm ghost"
                    onClick={() =>
                      run(
                        () =>
                          api(`/clubs/${club._id}/join`, {
                            method: 'POST'
                          }),
                        'Club application resubmitted. Waiting for approval.'
                      )
                    }
                  >
                    Apply again
                  </button>
                </>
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

  const [renderMsg, run] = useAct(() => {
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

      {renderMsg()}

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
            <h3>{person.user?.name || 'Student'}</h3>

            <small>
              {person.user?.department || 'Campus student'}
              {person.user?.year ? ` · Year ${person.user.year}` : ''}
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
                          body: { to: person.user?._id }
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
  run,
  hideIncoming = false
}) {
  if (!data) return null;

  const incoming = hideIncoming ? [] : (data.incoming || []);
  const outgoing = data.outgoing || [];

  return (
    <>
      <h3>{title}</h3>

      <Status
        empty={!incoming.length && !outgoing.length}
        text="No requests yet."
      />

      {!hideIncoming && incoming.length > 0 && (
        <>
          <h4>Incoming requests</h4>

          {incoming.map((request) => (
            <div className="item" key={request._id}>
              <div>
                <b>
                  {request[who]?.name || 'Student'} wants to connect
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
                      run(
                        () =>
                          api(`${path}/${request._id}`, {
                            method: 'PATCH',
                            body: { status: 'accepted' }
                          }),
                        'Request accepted.'
                      )
                    }
                  >
                    Accept
                  </button>

                  <button
                    className="btn sm ghost"
                    onClick={() =>
                      run(
                        () =>
                          api(`${path}/${request._id}`, {
                            method: 'PATCH',
                            body: { status: 'rejected' }
                          }),
                        'Request rejected.'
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
        </>
      )}

      {outgoing.length > 0 && (
        <>
          <h4>Outgoing requests</h4>

          {outgoing.map((request) => (
            <div className="item" key={request._id}>
              <div>
                <b>You asked {request[to]?.name || 'Member'}</b>
                {request.message && <small>{request.message}</small>}
                {request.rejectionReason && (
                  <small>Reason: {request.rejectionReason}</small>
                )}
              </div>

              <Badge c={stc[request.status]}>
                {request.status}
              </Badge>
            </div>
          ))}
        </>
      )}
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

  const [renderMsg, run] = useAct(() => {
    reload();
    requests.reload();
  });

  const [messages, setMessages] = useState({});

  return (
    <div>
      <h2>Peer mentorship</h2>

      <p className="muted">
        Connect with verified senior mentors for guidance on academics,
        projects and career preparation. Mentor accounts are managed by campus administrators.
      </p>

      {renderMsg()}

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
            <h3>{mentor.user?.name || 'Mentor'}</h3>

            <small>
              {mentor.user?.department || 'Campus mentor'}
              {mentor.user?.year ? ` · Year ${mentor.user.year}` : ''}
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
                            mentor: mentor.user?._id,
                            message: messages[mentor._id] || ''
                          }
                        }),
                      'Mentorship request sent. Waiting for mentor approval.'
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
        title="My mentorship requests"
        data={requests.data}
        who="mentee"
        to="mentor"
        path="/mentors/requests"
        run={run}
        hideIncoming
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

// ==========================================
// 8. STUDENT PROFILE
// ==========================================

export function Profile() {
  const { data, loading, error, reload } = useApi('/profile');
  const [formData, setFormData] = useState(null);
  const [renderMsg, run] = useAct(reload);

  const form = formData || {
    name: data?.name || '',
    department: data?.department || '',
    year: data?.year || 1,
    interests: (data?.interests || []).join(', '),
    academicGoals: data?.academicGoals || ''
  };

  const update = (field) => (e) => {
    setFormData({
      ...form,
      [field]: e.target.value
    });
  };

  const save = (e) => {
    e.preventDefault();
    run(
      () =>
        api('/profile', {
          method: 'PUT',
          body: {
            ...form,
            year: Number(form.year)
          }
        }),
      'Your profile has been updated.'
    );
  };

  return (
    <div>
      <h2>My profile</h2>
      <p className="muted">
        Keep your academic details and interests up to date.
      </p>

      <Status loading={loading} error={error} />
      {renderMsg()}

      {data && (
        <form className="card" onSubmit={save}>
          <label>Email</label>
          <input value={data.email || ''} disabled />

          <label>Full name</label>
          <input
            value={form.name}
            onChange={update('name')}
            required
          />

          <div className="row gap">
            <div style={{ flex: 1, minWidth: 160 }}>
              <label>Department</label>
              <input
                placeholder="e.g. CSE"
                value={form.department}
                onChange={update('department')}
              />
            </div>

            <div style={{ width: 120 }}>
              <label>Year</label>
              <input
                type="number"
                min="1"
                max="6"
                value={form.year}
                onChange={update('year')}
              />
            </div>
          </div>

          <label>Interests (comma separated)</label>
          <input
            placeholder="e.g. Web Development, JavaScript"
            value={form.interests}
            onChange={update('interests')}
          />

          <label>Academic goals</label>
          <textarea
            rows="3"
            maxLength="500"
            placeholder="Share your learning goals for this semester."
            value={form.academicGoals}
            onChange={update('academicGoals')}
          />

          <button className="btn sm" type="submit">
            Save profile
          </button>
        </form>
      )}
    </div>
  );
}
