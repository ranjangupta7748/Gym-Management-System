/**
 * FITZONE API Client (frontend/js/api.js)
 * Connects standalone HTML/JS frontend to PHP PDO MySQL endpoints in /backend/api/
 */
const FitZoneAPI = (() => {
  const BASE_URL = '../backend/api';
  let authToken = null;

  function setToken(token) {
    authToken = token;
  }

  function getToken() {
    return authToken;
  }

  async function request(endpoint, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    const response = await fetch(`${BASE_URL}/${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || `Request failed (${response.status})`);
    }
    return data;
  }

  return {
    setToken,
    getToken,
    login: (username, password) =>
      request('auth.php', { method: 'POST', body: JSON.stringify({ username, password }) }),
    getDashboard: () => request('dashboard.php'),
    getMembers: (search = '', status = 'all') =>
      request(`members.php?search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}`),
    createMember: (payload) =>
      request('members.php', { method: 'POST', body: JSON.stringify(payload) }),
    updateMember: (payload) =>
      request('members.php', { method: 'PUT', body: JSON.stringify(payload) }),
    deleteMember: (id) =>
      request(`members.php?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),
    getTrainers: () => request('trainers.php'),
    createTrainer: (payload) =>
      request('trainers.php', { method: 'POST', body: JSON.stringify(payload) }),
    deleteTrainer: (id) =>
      request(`trainers.php?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),
    getPlans: () => request('plans.php'),
    renewPlan: (payload) =>
      request('plans.php?action=renew', { method: 'POST', body: JSON.stringify(payload) }),
    getPayments: () => request('payments.php'),
    createPayment: (payload) =>
      request('payments.php', { method: 'POST', body: JSON.stringify(payload) }),
    getAttendance: (date) =>
      request(`attendance.php?date=${encodeURIComponent(date)}`),
    markAttendance: (payload) =>
      request('attendance.php', { method: 'POST', body: JSON.stringify(payload) }),
    getReports: () => request('reports.php'),
  };
})();
