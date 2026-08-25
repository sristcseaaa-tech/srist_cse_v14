const BASE = "/api/faculty";

async function handle(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const facultyApi = {
  // PUBLIC — every faculty member across every department. Optionally pass
  // a dept slug ("cse", "me", ...) to filter server-side.
  getAll: (dept) => fetch(dept ? `${BASE}?dept=${encodeURIComponent(dept)}` : BASE).then(handle)
};
