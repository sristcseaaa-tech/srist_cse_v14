const BASE = "/api/department";

async function handle(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

function authHeaders(token) {
  return { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
}

export const departmentApi = {
  // PUBLIC — used by the course/department page to render faculty, notices, events.
  get: (dept) => fetch(`${BASE}/${dept}`).then(handle),

  addFaculty: (dept, payload, token) =>
    fetch(`${BASE}/${dept}/faculty`, { method: "POST", headers: authHeaders(token), body: JSON.stringify(payload) }).then(handle),

  updateFaculty: (dept, id, payload, token) =>
    fetch(`${BASE}/${dept}/faculty/${id}`, { method: "PUT", headers: authHeaders(token), body: JSON.stringify(payload) }).then(handle),

  deleteFaculty: (dept, id, token) =>
    fetch(`${BASE}/${dept}/faculty/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }).then(handle),

  addNotice: (dept, payload, token) =>
    fetch(`${BASE}/${dept}/notices`, { method: "POST", headers: authHeaders(token), body: JSON.stringify(payload) }).then(handle),

  deleteNotice: (dept, id, token) =>
    fetch(`${BASE}/${dept}/notices/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }).then(handle),

  addEvent: (dept, payload, token) =>
    fetch(`${BASE}/${dept}/events`, { method: "POST", headers: authHeaders(token), body: JSON.stringify(payload) }).then(handle),

  deleteEvent: (dept, id, token) =>
    fetch(`${BASE}/${dept}/events/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }).then(handle)
};
