
// ==========================================
// API CONFIGURATION
// ==========================================

const BASE = (
  import.meta.env.VITE_API || 'http://localhost:5000/api'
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
