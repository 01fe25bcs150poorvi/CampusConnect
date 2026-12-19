
import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function MentorDashboard() {
  const { user } = useAuth();

  const [profile, setProfile] = useState({
    expertise: '',
    availability: '',
    bio: '',
    isAvailable: true
  });

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // ==========================================
  // LOAD MENTOR PROFILE AND APPLICATIONS
  // ==========================================

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [profileData, requestData] = await Promise.all([
        api('/mentors/profile'),
        api('/mentors/requests')
      ]);

      setProfile({
        expertise: Array.isArray(profileData?.expertise)
          ? profileData.expertise.join(', ')
          : '',
        availability: profileData?.availability || '',
        bio: profileData?.bio || '',
        isAvailable: profileData?.isAvailable ?? true
      });

      // Backend returns { incoming: [], outgoing: [] }
      // Mentor dashboard must display incoming applications.
      setRequests(
        Array.isArray(requestData?.incoming)
          ? requestData.incoming
          : []
      );

    } catch (err) {
      setError(err.message || 'Unable to load mentor dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // ==========================================
  // HANDLE PROFILE INPUTS
  // ==========================================

  const updateProfile = (field, value) => {
    setProfile(previous => ({
      ...previous,
      [field]: value
    }));
  };

  // ==========================================
  // SAVE MENTOR PROFILE
  // ==========================================

  const saveProfile = async (event) => {
    event.preventDefault();

    setSaving(true);
    setError('');
    setMessage('');

    try {
      await api('/mentors/profile', {
        method: 'PUT',
        body: {
          expertise: profile.expertise
            .split(',')
            .map(item => item.trim())
            .filter(Boolean),
          availability: profile.availability,
          bio: profile.bio,
          isAvailable: profile.isAvailable
        }
      });

      setMessage('Mentor profile saved successfully.');
      await loadDashboard();

    } catch (err) {
      setError(err.message || 'Unable to save mentor profile.');
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // ACCEPT OR REJECT MENTORSHIP APPLICATION
  // ==========================================

  const reviewRequest = async (requestId, status) => {
    const action = status === 'accepted' ? 'accept' : 'reject';

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this mentorship request?`
    );

    if (!confirmed) return;

    setActionId(requestId);
    setError('');
    setMessage('');

    try {
      await api(`/mentors/requests/${requestId}`, {
        method: 'PATCH',
        body: { status }
      });

      setMessage(
        status === 'accepted'
          ? 'Mentorship request accepted successfully.'
          : 'Mentorship request rejected.'
      );

      await loadDashboard();

    } catch (err) {
      setError(err.message || 'Unable to update request.');
    } finally {
      setActionId(null);
    }
  };

  // ==========================================
  // DASHBOARD UI
  // ==========================================

  const pendingCount = requests.filter(
    request => request.status === 'pending'
  ).length;

  const acceptedCount = requests.filter(
    request => request.status === 'accepted'
  ).length;

  const rejectedCount = requests.filter(
    request => request.status === 'rejected'
  ).length;

  return (
    <div className="page">

      <div className="page-heading">
        <h2>Mentor Dashboard</h2>
        <p className="muted">
          Welcome, {user?.name || 'Mentor'}! Manage your profile
          and review mentorship applications.
        </p>
      </div>

      {error && (
        <div className="err">
          {error}
        </div>
      )}

      {message && (
        <p className="success">
          {message}
        </p>
      )}

      {/* ======================================
          APPLICATION SUMMARY
      ====================================== */}

      <div className="grid2">

        <div className="card">
          <h3>Total Applications</h3>
          <h2>{requests.length}</h2>
        </div>

        <div className="card">
          <h3>Pending Applications</h3>
          <h2>{pendingCount}</h2>
        </div>

        <div className="card">
          <h3>Accepted Applications</h3>
          <h2>{acceptedCount}</h2>
        </div>

        <div className="card">
          <h3>Rejected Applications</h3>
          <h2>{rejectedCount}</h2>
        </div>

      </div>

      {/* ======================================
          MENTOR PROFILE
      ====================================== */}

      <div className="card">
        <h3>My Mentor Profile</h3>

        <p className="muted">
          Update your expertise and availability so students
          can find you and request mentorship.
        </p>

        <form onSubmit={saveProfile}>

          <label>Areas of Expertise</label>

          <input
            type="text"
            placeholder="Example: Programming, DSA, Placements"
            value={profile.expertise}
            onChange={event =>
              updateProfile('expertise', event.target.value)
            }
            required
          />

          <label>Availability</label>

          <input
            type="text"
            placeholder="Example: Weekdays 4 PM - 6 PM"
            value={profile.availability}
            onChange={event =>
              updateProfile('availability', event.target.value)
            }
            required
          />

          <label>About Me</label>

          <textarea
            placeholder="Write a short introduction about yourself and how you can guide students."
            value={profile.bio}
            onChange={event =>
              updateProfile('bio', event.target.value)
            }
            rows="4"
            maxLength="400"
            required
          />

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={profile.isAvailable}
              onChange={event =>
                updateProfile('isAvailable', event.target.checked)
              }
            />
            Available to receive mentorship requests
          </label>

          <button
            type="submit"
            className="btn"
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Mentor Profile'}
          </button>

        </form>
      </div>

      {/* ======================================
          MENTORSHIP APPLICATIONS
      ====================================== */}

      <div className="card">

        <div className="section-heading">
          <div>
            <h3>Mentorship Applications</h3>
            <p className="muted">
              Review requests sent by students.
            </p>
          </div>

          <button
            className="btn sm"
            type="button"
            onClick={loadDashboard}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="muted">Loading applications...</p>
        ) : requests.length === 0 ? (
          <p className="muted empty">
            No mentorship applications received yet.
          </p>
        ) : (

          <div className="grid2">

            {requests.map(request => {

              const student = request.mentee || {};
              const isPending = request.status === 'pending';

              return (
                <div className="card" key={request._id}>

                  <h3>{student.name || 'Student'}</h3>

                  <p className="muted">
                    {student.department || 'Department not provided'}
                    {student.year
                      ? ` · Year ${student.year}`
                      : ''}
                  </p>

                  <div>
                    <strong>Message from student</strong>
                    <p>
                      {request.message || 'No message provided.'}
                    </p>
                  </div>

                  <p>
                    <strong>Status: </strong>

                    <span className={`badge ${
                      request.status === 'accepted'
                        ? 'grn'
                        : request.status === 'rejected'
                          ? 'pink'
                          : 'yel'
                    }`}>
                      {request.status}
                    </span>
                  </p>

                  {isPending && (
                    <div className="actions">

                      <button
                        type="button"
                        className="btn sm"
                        disabled={actionId === request._id}
                        onClick={() =>
                          reviewRequest(request._id, 'accepted')
                        }
                      >
                        {actionId === request._id
                          ? 'Please wait...'
                          : 'Accept'}
                      </button>

                      <button
                        type="button"
                        className="btn sm secondary"
                        disabled={actionId === request._id}
                        onClick={() =>
                          reviewRequest(request._id, 'rejected')
                        }
                      >
                        Reject
                      </button>

                    </div>
                  )}

                  {!isPending && (
                    <p className="muted">
                      This application has already been reviewed.
                    </p>
                  )}

                </div>
              );
            })}

          </div>
        )}

      </div>

    </div>
  );
}
