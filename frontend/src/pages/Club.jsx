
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

export default function ClubDashboard() {
  const { user } = useAuth();

  const [clubs, setClubs] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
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

    try {
      await api(`/club/requests/${requestId}`, {
        method: 'PATCH',
        body: { status }
      });

      await loadDashboard();
    } catch (err) {
      setError(err.message || `Unable to ${action} application.`);
    } finally {
      setProcessing('');
    }
  };

  const getStudentName = (request) => {
    const student = request.student || request.user || request.applicant;
    return student?.name || student?.email || 'Student';
  };

  const getStudentEmail = (request) => {
    const student = request.student || request.user || request.applicant;
    return student?.email || '';
  };

  const getClubName = (request) => {
    const club = request.club;
    return typeof club === 'object' ? club?.name : '';
  };

  if (loading) {
    return <div className="page"><p>Loading club dashboard...</p></div>;
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Club Representative Dashboard</h1>
          <p className="muted">
            Welcome, {user?.name || 'Representative'}!
            Manage your club and review student applications.
          </p>
        </div>

        <button className="btn" onClick={loadDashboard}>
          Refresh
        </button>
      </div>

      {error && <p className="err">{error}</p>}

      <section className="card">
        <h2>My Assigned Clubs</h2>

        {clubs.length === 0 ? (
          <p className="muted">
            No clubs are assigned to your account yet.
            Ask the administrator to assign a club representative.
          </p>
        ) : (
          <div className="club-list">
            {clubs.map((club) => (
              <div className="card" key={club._id || club.id}>
                <h3>{club.name}</h3>
                <p>{club.description}</p>
                <p><strong>Category:</strong> {club.category || 'Not specified'}</p>
                <p><strong>Meeting:</strong> {club.meeting || 'Not specified'}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <h2>Student Applications</h2>
        <p className="muted">
          Review applications and decide whether students can join your club.
        </p>

        {requests.length === 0 ? (
          <p className="muted">
            No student applications are available.
          </p>
        ) : (
          <div className="application-list">
            {requests.map((request) => {
              const id = request._id || request.id;
              const status = (request.status || 'pending').toLowerCase();

              return (
                <div className="card application-card" key={id}>
                  <h3>{getStudentName(request)}</h3>

                  {getStudentEmail(request) && (
                    <p>{getStudentEmail(request)}</p>
                  )}

                  {getClubName(request) && (
                    <p><strong>Club:</strong> {getClubName(request)}</p>
                  )}

                  <p>
                    <strong>Message:</strong>{' '}
                    {request.applicationMessage || request.message || 'No message provided.'}
                  </p>

                  <p>
                    <strong>Status:</strong>{' '}
                    <span className={`badge ${status}`}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </span>
                  </p>

                  {status === 'pending' && (
                    <div className="actions">
                      <button
                        className="btn"
                        disabled={processing === id}
                        onClick={() => updateRequest(id, 'accepted')}
                      >
                        {processing === id ? 'Processing...' : 'Accept'}
                      </button>

                      <button
                        className="btn btn-danger"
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
