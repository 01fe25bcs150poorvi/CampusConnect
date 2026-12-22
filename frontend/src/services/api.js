
// ==========================================
// API CONFIGURATION
// ==========================================

const DEFAULT_API = import.meta.env.PROD
  ? 'https://campusconnect-backend-production-ff1c90da.up.railway.app/api'
  : 'http://localhost:5000/api';

const BASE = (
  import.meta.env.VITE_API || DEFAULT_API
).replace(/\/+$/, '');

// ==========================================
// COMMON API FUNCTION
// ==========================================

export async function api(path, { method = 'GET', body } = {}) {
  // Get the saved login token
  const token = localStorage.getItem('cc_token');

  let response;

  // Send request to backend
  try {
    response = await fetch(BASE + path, {
      method,

      headers: {
        'Content-Type': 'application/json',

        ...(token
          ? { Authorization: 'Bearer ' + token }
          : {})
      },

      body: body !== undefined
        ? JSON.stringify(body)
        : undefined
    });
  } catch (error) {
    throw new Error(
      'Cannot reach the server. Is the backend running?'
    );
  }

  // Read backend response
  const data = await response.json().catch(() => ({}));

  // Handle errors
  if (!response.ok) {
    throw new Error(data.message || 'Request failed');
  }

  // Return successful response
  return data;
}
