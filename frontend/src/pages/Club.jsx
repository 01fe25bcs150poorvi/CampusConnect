
import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

function getArray(data, keys) {
  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  return [];
}

const badgeTone = {
  accepted: 'grn',
  rejected: 'pink',
  pending: 'yel'
};

export default function ClubDashboard() {
  const { user } = useAuth();

  const [clubs, setClubs] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [processing, setProcessing] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [clubData, requestData] = await Promise.all([
        api('/club/my-clubs'),
        api('/club/requests')
      ]);

      setClubs(getArray(clubData, ['clubs', 'myClubs', 'data']));
      setRequests(getArray(requestData, ['requests', 'applications', 'data']));
    } catch (err) {
      setError(err.message || 'Unable to load club dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const updateRequest = async (requestId, status) => {
    const action = status === 'accepted' ? 'accept' : 'reject';

    if (!window.confirm(`Are you sure you want to ${action} this application?`)) {
      return;
    }

    setProcessing(requestId);
    setError('');
    setMessage('');

    try {
      await api(`/club/requests/${requestId}`, {
        method: 'PATCH',
        body: { status }
      });

      setMessage(
        status === 'accepted'
          ? 'Application accepted successfully.'
          : 'Application rejected.'
      );

      await loadDashboard();
    } catch (err) {
      setError(err.message || `Unable to ${action} application.`);
    } finally {
      setProcessing('');
    }
  };

  const getStudent = (request) =>
    request.student || request.user || request.applicant || {};

  const getClubName = (request) =>
    typeof request.club === 'object' ? request.club?.name : '';

  const pendingCount = requests.filter(r => r.status === 'pending').length;
  const acceptedCount = requests.filter(r => r.status === 'accepted').length;
  const rejectedCount = requests.filter(r => r.status === 'rejected').length;

  if (loading) {
    return <div className="page"><p className="muted">Loading club dashboard...</p></div>;
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>Club Representative Dashboard</h2>
          <p className="muted">
            Welcome, {user?.name || 'Representative'}!
            Manage your assigned club and review student applications.
          </p>
        </div>

        <button className="btn sm ghost" onClick={loadDashboard}>
          Refresh
        </button>
      </div>

      {error && <p className="err">{error}</p>}
      {message && <p className="okmsg">{message}</p>}

      <div className="stats four">
        <div className="stat lav">
          <b>{clubs.length}</b>
          <span>Assigned clubs</span>
        </div>
        <div className="stat">
          <b>{pendingCount}</b>
          <span>Pending</span>
        </div>
        <div className="stat grn">
          <b>{acceptedCount}</b>
          <span>Accepted</span>
        </div>
        <div className="stat pink">
          <b>{rejectedCount}</b>
          <span>Rejected</span>
        </div>
      </div>

      <section className="card section-gap">
        <h3>My Assigned Clubs</h3>

        {clubs.length === 0 ? (
          <p className="muted empty">
            No clubs are assigned to your account yet.
            Ask the administrator to assign a club representative.
          </p>
        ) : (
          <div className="grid2">
            {clubs.map((club) => (
              <div className="card" key={club._id || club.id}>
                <span className="badge lav">{club.category || 'Club'}</span>
                <h3>{club.name}</h3>
                <p className="muted">{club.description}</p>
                <small>Meeting: {club.meeting || 'Not specified'}</small>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card section-gap">
        <h3>Student Applications</h3>
        <p className="muted">
          Review applications and decide whether students can join your club.
        </p>

        {requests.length === 0 ? (
          <p className="muted empty">
            No student applications are available.
          </p>
        ) : (
          <div className="grid2">
            {requests.map((request) => {
              const id = request._id || request.id;
              const status = (request.status || 'pending').toLowerCase();
              const student = getStudent(request);

              return (
                <div className="card" key={id}>
                  <h3>{student.name || student.email || 'Student'}</h3>

                  <small>
                    {student.email || ''}
                    {student.department ? ` · ${student.department}` : ''}
                    {student.year ? ` · Year ${student.year}` : ''}
                  </small>

                  {getClubName(request) && (
                    <p><strong>Club:</strong> {getClubName(request)}</p>
                  )}

                  <p className="muted">
                    {request.applicationMessage || request.message || 'No message provided.'}
                  </p>

                  <p>
                    <span className={`badge ${badgeTone[status] || 'lav'}`}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </span>
                  </p>

                  {status === 'pending' && (
                    <div className="mentor-actions">
                      <button
                        type="button"
                        className="mentor-btn-accept"
                        disabled={processing === id}
                        onClick={() => updateRequest(id, 'accepted')}
                      >
                        {processing === id ? 'Processing...' : 'Accept'}
                      </button>

                      <button
                        type="button"
                        className="mentor-btn-reject"
                        disabled={processing === id}
                        onClick={() => updateRequest(id, 'rejected')}
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
