const BASE = "/api/content";

async function handle(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const contentApi = {
  getAll: () => fetch(BASE).then(handle),

  getSection: (section) => fetch(`${BASE}/${section}`).then(handle),

  // fields: { key: { type, value, label }, ... }
  saveSection: (section, fields, token) =>
    fetch(`${BASE}/${section}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ fields })
    }).then(handle),

  deleteField: (section, key, token) =>
    fetch(`${BASE}/${section}/${key}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` }
    }).then(handle)
};
