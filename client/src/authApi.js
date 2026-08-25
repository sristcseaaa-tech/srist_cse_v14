const BASE = "/api/auth";

async function handle(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "Request failed");
    if (data.code) err.code = data.code; // e.g. "EMAIL_NOT_VERIFIED"
    throw err;
  }
  return data;
}

export const authApi = {
  signup: (payload) =>
    fetch(`${BASE}/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then(handle),

  // Email verification is now a 6-digit code (not a click-through link) —
  // used right after signup and after an admin creates an employee account.
  verifyEmailOtp: ({ email, otp }) =>
    fetch(`${BASE}/verify-email/otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp })
    }).then(handle),

  resendVerification: (email) =>
    fetch(`${BASE}/verify-email/resend-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    }).then(handle),

  // Login with password — logs in directly, returns { token, user }.
  login: (payload) =>
    fetch(`${BASE}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then(handle),

  // Login with OTP, step 1 — no password, just an email. Sends a 6-digit
  // code and returns { otpRequired: true, email }.
  requestLoginOtp: (email) =>
    fetch(`${BASE}/login/otp/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    }).then(handle),

  // Login with OTP, step 2: submit the 6-digit code. Returns { token, user }.
  verifyLoginOtp: ({ email, otp }) =>
    fetch(`${BASE}/login/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp })
    }).then(handle),

  resendLoginOtp: (email) =>
    fetch(`${BASE}/login/resend-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    }).then(handle),

  me: (token) =>
    fetch(`${BASE}/me`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(handle),

  logout: (token) =>
    fetch(`${BASE}/logout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` }
    }).then(handle),

  updateProfile: (payload, token) =>
    fetch(`${BASE}/profile`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    }).then(handle),

  // imageDataUrl: a base64 "data:image/...;base64,..." string (read from the
  // <input type="file"> via FileReader on the client — see Profile.jsx).
  uploadProfilePhoto: (imageDataUrl, token) =>
    fetch(`${BASE}/profile/photo`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ imageDataUrl })
    }).then(handle),

  removeProfilePhoto: (token) =>
    fetch(`${BASE}/profile/photo`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` }
    }).then(handle),

  // birthday: "YYYY-MM-DD". One-time — the server rejects this once the
  // account already has a birthday on file (it's a security factor now).
  setBirthday: (birthday, token) =>
    fetch(`${BASE}/profile/birthday`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ birthday })
    }).then(handle),

  // ---------- Admin: employee / user management ----------
  // Creates a brand-new employee account directly (name, email, password,
  // role, department). This is the only way accounts get created now that
  // public /signup is closed — only an admin can reach this.
  adminCreateUser: (payload, token) =>
    fetch(`${BASE}/admin/users`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    }).then(handle),

  adminListUsers: (token) =>
    fetch(`${BASE}/admin/users`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(handle),

  adminDeleteUser: (id, token) =>
    fetch(`${BASE}/admin/users/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` }
    }).then(handle),

  // role: "user" | "editor" | "admin"; editorDept required when role is "editor"
  adminSetUserRole: (id, { role, editorDept }, token) =>
    fetch(`${BASE}/admin/users/${id}/role`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ role, editorDept })
    }).then(handle),

  // Step 1 of changing password: verify birthday + currentPassword
  // server-side and get a 6-digit code emailed to the account.
  requestPasswordOtp: ({ currentPassword, birthday }, token) =>
    fetch(`${BASE}/password/request-otp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ currentPassword, birthday })
    }).then(handle),

  // Step 2: submit the code + the new password to actually apply it.
  verifyPasswordOtp: ({ otp, newPassword }, token) =>
    fetch(`${BASE}/password/verify-otp`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ otp, newPassword })
    }).then(handle)
};
