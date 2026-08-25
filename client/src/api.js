const BASE = "/api";

async function get(path) {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`Request failed: ${path}`);
  return res.json();
}

export const api = {
  getStats: () => get("/stats"),
  getCourses: () => get("/courses"),
  getRecruiters: () => get("/recruiters"),
  getContent: () => get("/content"),
  getContentSection: (section) => get(`/content/${section}`),
  sendMessage: (payload) =>
    fetch(`${BASE}/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then((res) => {
      if (!res.ok) throw new Error("Failed to send message");
      return res.json();
    })
};
