const BASE = "/api/exam-cell";

async function handle(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

function authHeaders(token) {
  return { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
}

export const examCellApi = {
  // PUBLIC — every exam notice, every year. Used by the Home page summary.
  getAll: () => fetch(BASE).then(handle),

  // PUBLIC — one year's exam notices. Used by /exam-cells/:year.
  getYear: (year) => fetch(`${BASE}/${year}`).then(handle),

  addNotice: (year, payload, token) =>
    fetch(`${BASE}/${year}`, { method: "POST", headers: authHeaders(token), body: JSON.stringify(payload) }).then(handle),

  deleteNotice: (year, id, token) =>
    fetch(`${BASE}/${year}/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }).then(handle)
};
