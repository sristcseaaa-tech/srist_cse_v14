import React, { useEffect, useState } from "react";
import { Navigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { authApi } from "../authApi.js";
import { courseList } from "../data/courses.jsx";

// One row's pending role/dept edit, keyed by user id, so each row can be
// changed independently before "Save" is clicked.
function initialDraft(u) {
  return { role: u.role, editorDept: u.editorDept || courseList[0].slug };
}

// Blank state for the "Add employee" form at the top of the page.
function emptyNewEmployee() {
  return { name: "", email: "", password: "", department: courseList[0].slug, role: "user" };
}

export default function AdminUsers() {
  const { user, token, loading, isLoggedIn, adminCreateUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [fetchError, setFetchError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [drafts, setDrafts] = useState({}); // id -> { role, editorDept }
  const [rowStatus, setRowStatus] = useState({}); // id -> { ok, msg }
  const [rowBusy, setRowBusy] = useState({}); // id -> bool

  // ---- Add employee form ----
  // This is the only place employee profiles get created now — public
  // sign-up is closed, so an admin sets the name, email, temporary
  // password, department, and role all in one go.
  const [newEmployee, setNewEmployee] = useState(emptyNewEmployee());
  const [createBusy, setCreateBusy] = useState(false);
  const [createStatus, setCreateStatus] = useState(null);

  function load() {
    setFetchError(null);
    authApi
      .adminListUsers(token)
      .then(({ users }) => {
        setUsers(users);
        const d = {};
        users.forEach((u) => { d[u.id] = initialDraft(u); });
        setDrafts(d);
      })
      .catch((err) => setFetchError(err.message));
  }

  useEffect(() => {
    if (token && user?.isAdmin) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user?.isAdmin]);

  if (!loading && !isLoggedIn) return <Navigate to="/sign-in" replace />;
  if (!loading && isLoggedIn && !user?.isAdmin) return <Navigate to="/" replace />;
  if (loading) return null;

  function updateDraft(id, patch) {
    setDrafts((d) => ({ ...d, [id]: { ...d[id], ...patch } }));
  }

  function updateNewEmployee(patch) {
    setNewEmployee((f) => ({ ...f, ...patch }));
  }

  async function createEmployee(e) {
    e.preventDefault();
    setCreateStatus(null);
    setCreateBusy(true);
    try {
      const { user: created } = await adminCreateUser({
        name: newEmployee.name,
        email: newEmployee.email,
        password: newEmployee.password,
        role: newEmployee.role,
        department: newEmployee.department,
        // For an editor, the department they belong to is also the one
        // they're scoped to edit.
        editorDept: newEmployee.role === "editor" ? newEmployee.department : undefined
      });
      setUsers((list) => [created, ...list]);
      setDrafts((d) => ({ ...d, [created.id]: initialDraft(created) }));
      setNewEmployee(emptyNewEmployee());
      setCreateStatus({
        ok: true,
        msg: `${created.name}'s account was created. We emailed them a 6-digit code — they must verify it on the log-in page before they can log in.`
      });
    } catch (err) {
      setCreateStatus({ ok: false, msg: err.message });
    } finally {
      setCreateBusy(false);
    }
  }

  async function saveRole(u) {
    const draft = drafts[u.id];
    setRowBusy((b) => ({ ...b, [u.id]: true }));
    setRowStatus((s) => ({ ...s, [u.id]: null }));
    try {
      const { user: updated } = await authApi.adminSetUserRole(
        u.id,
        { role: draft.role, editorDept: draft.role === "editor" ? draft.editorDept : undefined },
        token
      );
      setUsers((list) => list.map((x) => (x.id === u.id ? updated : x)));
      setRowStatus((s) => ({ ...s, [u.id]: { ok: true, msg: "Updated." } }));
    } catch (err) {
      setRowStatus((s) => ({ ...s, [u.id]: { ok: false, msg: err.message } }));
    } finally {
      setRowBusy((b) => ({ ...b, [u.id]: false }));
    }
  }

  async function deleteUser(u) {
    if (!window.confirm(`Delete ${u.name}'s account (${u.email})? This can't be undone.`)) return;
    setRowBusy((b) => ({ ...b, [u.id]: true }));
    setRowStatus((s) => ({ ...s, [u.id]: null }));
    try {
      await authApi.adminDeleteUser(u.id, token);
      setUsers((list) => list.filter((x) => x.id !== u.id));
    } catch (err) {
      setRowStatus((s) => ({ ...s, [u.id]: { ok: false, msg: err.message } }));
      setRowBusy((b) => ({ ...b, [u.id]: false }));
    }
  }

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card admin-card">
          <div className="eyebrow" style={{ justifyContent: "center" }}>ADMIN</div>
          <h2 className="auth-title">Employees & accounts</h2>
          <p className="auth-sub">
            See every account, remove one, or give someone editor privileges for a department
            (or full admin access).
          </p>

          {/* ---------- Add employee ---------- */}
          <div className="profile-divider" />
          <h3 className="profile-subtitle">Add a new employee</h3>
          <p className="auth-sub">
            Public sign-up is closed — this is the only way a new account gets created. Set their
            department and role now; they can log in right away with the password you give them.
          </p>

          <form onSubmit={createEmployee} className="editor-add-form">
            <div className="field">
              <label>Full name</label>
              <input
                required
                value={newEmployee.name}
                onChange={(e) => updateNewEmployee({ name: e.target.value })}
                placeholder="Employee's full name"
                disabled={createBusy}
              />
            </div>
            <div className="field">
              <label>Email</label>
              <input
                required
                type="email"
                value={newEmployee.email}
                onChange={(e) => updateNewEmployee({ email: e.target.value })}
                placeholder="name@srist.ac.in"
                disabled={createBusy}
              />
            </div>
            <div className="field">
              <label>Temporary password</label>
              <input
                required
                type="text"
                minLength={6}
                value={newEmployee.password}
                onChange={(e) => updateNewEmployee({ password: e.target.value })}
                placeholder="At least 6 characters"
                disabled={createBusy}
              />
            </div>
            <div className="field">
              <label>Department</label>
              <select
                value={newEmployee.department}
                onChange={(e) => updateNewEmployee({ department: e.target.value })}
                disabled={createBusy}
              >
                {courseList.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.code} — {c.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Role</label>
              <select
                value={newEmployee.role}
                onChange={(e) => updateNewEmployee({ role: e.target.value })}
                disabled={createBusy}
              >
                <option value="user">Normal user</option>
                <option value="editor">Editor (manages the department above)</option>
                <option value="exam_role">Exam Cell (manages Exam Cell notices only)</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button type="submit" className="btn btn-solid" disabled={createBusy}>
              {createBusy ? "Creating..." : "Create employee profile"}
            </button>
            {createStatus && (
              <p className={`form-status ${createStatus.ok ? "ok" : "err"}`}>
                {createStatus.ok ? "✓ " : "✗ "}{createStatus.msg}
              </p>
            )}
          </form>

          {fetchError && <p className="form-status err">✗ {fetchError}</p>}

          <div className="profile-divider" />
          <h3 className="profile-subtitle">Existing accounts</h3>
          <div className="admin-user-list">
            {users.map((u) => {
              const draft = drafts[u.id] || initialDraft(u);
              const status = rowStatus[u.id];
              const busyRow = !!rowBusy[u.id];
              const isSelf = u.id === user.id;

              return (
                <div className="admin-user-row" key={u.id}>
                  <div className="admin-user-identity">
                    <div className="admin-user-avatar">
                      {u.profileImage ? (
                        <img src={u.profileImage} alt="" />
                      ) : (
                        <span>{(u.name || "?").trim().charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                    <div>
                      <div className="admin-user-name">
                        {u.name} {isSelf && <span className="admin-user-you">(you)</span>}
                      </div>
                      <div className="admin-user-email">{u.email}</div>
                      <div className="admin-user-meta">
                        <span className={`role-badge role-${u.role}`}>{u.role}</span>
                        {u.role === "editor" && u.editorDept && (
                          <span className="role-badge role-dept">{u.editorDept.toUpperCase()}</span>
                        )}
                        {u.role !== "editor" && u.department && (
                          <span className="role-badge role-dept">{u.department.toUpperCase()}</span>
                        )}
                        {!u.emailVerified && <span className="role-badge role-unverified">unverified</span>}
                      </div>
                    </div>
                  </div>

                  {!isSelf && (
                    <div className="admin-user-controls">
                      <select
                        value={draft.role}
                        onChange={(e) => updateDraft(u.id, { role: e.target.value })}
                        disabled={busyRow}
                      >
                        <option value="user">Normal user</option>
                        <option value="editor">Editor</option>
                        <option value="exam_role">Exam Cell</option>
                        <option value="admin">Admin</option>
                      </select>

                      {draft.role === "editor" && (
                        <select
                          value={draft.editorDept}
                          onChange={(e) => updateDraft(u.id, { editorDept: e.target.value })}
                          disabled={busyRow}
                        >
                          {courseList.map((c) => (
                            <option key={c.slug} value={c.slug}>{c.code} — {c.name}</option>
                          ))}
                        </select>
                      )}

                      <button type="button" className="btn btn-solid" onClick={() => saveRole(u)} disabled={busyRow}>
                        {busyRow ? "Saving..." : "Save"}
                      </button>
                      <button type="button" className="link-btn admin-delete-btn" onClick={() => deleteUser(u)} disabled={busyRow}>
                        Delete
                      </button>
                    </div>
                  )}

                  {status && (
                    <p className={`form-status ${status.ok ? "ok" : "err"}`} style={{ marginTop: 6 }}>
                      {status.ok ? "✓ " : "✗ "}{status.msg}
                    </p>
                  )}
                </div>
              );
            })}
            {!users.length && !fetchError && <p className="auth-sub">No accounts yet.</p>}
          </div>

          <p className="auth-switch">
            <Link to="/editor" className="link-btn">Go to the department editor →</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
