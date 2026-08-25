import React, { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { taskApi } from "../taskApi.js";
import { courseList } from "../data/courses.jsx";
import DateChoiceField from "../components/DateChoiceField.jsx";

const CATEGORY_TABS = [
  { key: "own_dept", label: "Own Dept" },
  { key: "other_dept", label: "Other Dept" },
  { key: "exam_cell", label: "Exam Cell Task" },
  { key: "admin_task", label: "Admin Task" }
];

const VIEW_TABS = [
  { key: "send", label: "Send", hint: "Tasks you've submitted" },
  { key: "receive", label: "Receive", hint: "Tasks submitted to you" }
];

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.readAsDataURL(file);
  });
}

function ownDeptOf(user) {
  return (user?.role === "editor" && user?.editorDept) || user?.department || null;
}

function emptyForm() {
  return { title: "", message: "", dept: "", broadcastAll: false, toUserEmail: "", dueDate: "" };
}

// Small file-picker + preview strip shared by both the "send a task" form
// and the "respond to a task" form below.
function AttachmentPicker({ attachments, onAdd, onRemove }) {
  const photoRef = useRef(null);
  const fileRef = useRef(null);

  async function handle(kind, e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await fileToDataUrl(file);
      onAdd({ kind, name: file.name, data });
    } finally {
      e.target.value = "";
    }
  }

  return (
    <>
      <div className="field">
        <label>Attach a photo</label>
        <input ref={photoRef} type="file" accept="image/*" onChange={(e) => handle("photo", e)} />
      </div>
      <div className="field">
        <label>Attach a file</label>
        <input ref={fileRef} type="file" onChange={(e) => handle("file", e)} />
      </div>
      {!!attachments.length && (
        <div className="task-attachments task-attachments-pending">
          {attachments.map((a, i) => (
            <span key={i} className="task-pending-chip">
              {a.kind === "photo" ? "🖼" : "📎"} {a.name || "file"}
              <button type="button" onClick={() => onRemove(i)}>✕</button>
            </span>
          ))}
        </div>
      )}
    </>
  );
}

function AttachmentGallery({ attachments }) {
  if (!attachments?.length) return null;
  return (
    <div className="task-attachments">
      {attachments.map((a, i) =>
        a.kind === "photo" ? (
          <img key={i} src={a.data} alt={a.name || "attachment"} className="task-attachment-img" />
        ) : (
          <a key={i} href={a.data} download={a.name || "file"} className="task-attachment-file">
            📎 {a.name || "file"}
          </a>
        )
      )}
    </div>
  );
}

export default function TaskCenter() {
  const { user, token, loading, isLoggedIn } = useAuth();
  const [params, setParams] = useSearchParams();

  const view = VIEW_TABS.some((v) => v.key === params.get("view")) ? params.get("view") : "receive";
  const category = CATEGORY_TABS.some((t) => t.key === params.get("cat")) ? params.get("cat") : "own_dept";

  const [tasks, setTasks] = useState([]);
  const [listErr, setListErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState(emptyForm());
  const [attachments, setAttachments] = useState([]);
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Per-task pending response (Receive view only): { [taskId]: { message, attachments } }
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replyBusyId, setReplyBusyId] = useState(null);

  const isAdmin = !!user?.isAdmin;
  const myDept = ownDeptOf(user);
  const canBroadcast = isAdmin || user?.role === "editor";

  function load(cat, v) {
    if (!token) return;
    setListErr(null);
    setBusy(true);
    taskApi
      .list(cat, token, v === "send" ? "sent" : "received")
      .then(({ tasks }) => setTasks(tasks))
      .catch((err) => setListErr(err.message))
      .finally(() => setBusy(false));
  }

  useEffect(() => {
    load(category, view);
    setForm(emptyForm());
    setAttachments([]);
    setStatus(null);
    setReplyDrafts({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, view, token]);

  if (!loading && !isLoggedIn) return <Navigate to="/sign-in" replace />;
  if (loading) return null;

  function setView(v) {
    setParams({ view: v, cat: category });
  }
  function setTab(cat) {
    setParams({ view, cat });
  }

  const deptOptions = useMemo(() => {
    if (category === "own_dept") return courseList;
    return courseList.filter((c) => c.slug !== myDept);
  }, [category, myDept]);

  const needsDeptSelect = (category === "own_dept" && isAdmin) || category === "other_dept";

  async function submitTask(e) {
    e.preventDefault();
    setStatus(null);
    setSubmitting(true);
    try {
      const payload = {
        category,
        title: form.title,
        message: form.message,
        attachments,
        dueDate: form.dueDate,
        toUserEmail: form.toUserEmail || undefined,
        dept: form.broadcastAll ? "all" : form.dept || undefined
      };
      const { task } = await taskApi.create(payload, token);
      setTasks((list) => [task, ...list]);
      setForm(emptyForm());
      setAttachments([]);
      setStatus({ ok: true, msg: "Task sent." });
    } catch (err) {
      setStatus({ ok: false, msg: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleStatus(t) {
    try {
      const next = t.status === "done" ? "open" : "done";
      const { task } = await taskApi.setStatus(t._id, next, token);
      setTasks((list) => list.map((x) => (x._id === task._id ? task : x)));
    } catch (err) {
      setStatus({ ok: false, msg: err.message });
    }
  }

  async function removeTask(id) {
    try {
      await taskApi.remove(id, token);
      setTasks((list) => list.filter((t) => t._id !== id));
    } catch (err) {
      setStatus({ ok: false, msg: err.message });
    }
  }

  function updateDraft(id, patch) {
    setReplyDrafts((d) => ({ ...d, [id]: { message: "", attachments: [], ...d[id], ...patch } }));
  }

  async function submitResponse(id) {
    const draft = replyDrafts[id] || { message: "", attachments: [] };
    if (!draft.message.trim() && !draft.attachments.length) {
      setStatus({ ok: false, msg: "Add a message or an attachment before submitting your response." });
      return;
    }
    setReplyBusyId(id);
    try {
      const { task } = await taskApi.respond(id, { message: draft.message, attachments: draft.attachments }, token);
      setTasks((list) => list.map((x) => (x._id === task._id ? task : x)));
      setReplyDrafts((d) => ({ ...d, [id]: { message: "", attachments: [] } }));
      setStatus({ ok: true, msg: "Response submitted." });
    } catch (err) {
      setStatus({ ok: false, msg: err.message });
    } finally {
      setReplyBusyId(null);
    }
  }

  function targetLabel(t) {
    if (t.toDept === "all") return "All Departments";
    if (t.toDept) return t.toDept.toUpperCase();
    if (t.toUserEmail) return t.toUserEmail;
    if (t.category === "exam_cell") return "Exam Cell";
    if (t.category === "admin_task") return "Admin";
    return "—";
  }

  // "Receive" tasks grouped sender-wise — a little menu of who's sent you
  // something, each with their own task list underneath, instead of one
  // long undifferentiated feed.
  const senderGroups = useMemo(() => {
    if (view !== "receive") return null;
    const map = new Map();
    for (const t of tasks) {
      const key = t.fromName || "Unknown sender";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(t);
    }
    return Array.from(map.entries());
  }, [tasks, view]);

  function renderTaskItem(t, { showRespond }) {
    const draft = replyDrafts[t._id] || { message: "", attachments: [] };
    return (
      <div className="editor-list-item task-item" key={t._id}>
        <div className="editor-list-body">
          <div className="editor-list-title">
            {t.title} <span className={`task-status-badge ${t.status}`}>{t.status === "done" ? "Done" : "Open"}</span>
          </div>
          <div className="editor-list-sub">
            From {t.fromName} ({t.fromRole}) → {targetLabel(t)}
            {t.dueDate && ` · Due ${t.dueDate}`}
          </div>
          {t.message && <div className="editor-list-sub task-message">{t.message}</div>}
          <AttachmentGallery attachments={t.attachments} />

          {!!t.responses?.length && (
            <div className="task-responses">
              {t.responses.map((r, i) => (
                <div className="task-response" key={i}>
                  <div className="task-response-head">{r.byName} responded</div>
                  {r.message && <div className="task-message">{r.message}</div>}
                  <AttachmentGallery attachments={r.attachments} />
                </div>
              ))}
            </div>
          )}

          {showRespond && (
            <div className="task-respond-form">
              <textarea
                placeholder="Write your response..."
                value={draft.message}
                onChange={(e) => updateDraft(t._id, { message: e.target.value })}
              />
              <AttachmentPicker
                attachments={draft.attachments}
                onAdd={(a) => updateDraft(t._id, { attachments: [...draft.attachments, a] })}
                onRemove={(idx) => updateDraft(t._id, { attachments: draft.attachments.filter((_, i) => i !== idx) })}
              />
              <button
                type="button"
                className="btn btn-solid task-respond-btn"
                disabled={replyBusyId === t._id}
                onClick={() => submitResponse(t._id)}
              >
                {replyBusyId === t._id ? "Submitting..." : "Submit response"}
              </button>
            </div>
          )}
        </div>
        <div className="task-item-actions">
          <button type="button" className="link-btn" onClick={() => toggleStatus(t)}>
            Mark {t.status === "done" ? "open" : "done"}
          </button>
          {!showRespond && (
            <button type="button" className="link-btn admin-delete-btn" onClick={() => removeTask(t._id)}>
              Remove
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card editor-card">
          <div className="eyebrow" style={{ justifyContent: "center" }}>TASK &amp; COMMUNICATION</div>
          <h2 className="auth-title">Task Center</h2>
          <p className="auth-sub">
            Send and receive tasks or messages — with photos, files, or plain text — across your own
            department, other departments, the Exam Cell, or Admin.
          </p>

          <div className="task-view-tabs">
            {VIEW_TABS.map((v) => (
              <button
                key={v.key}
                type="button"
                className={`task-view-tab ${view === v.key ? "active" : ""}`}
                onClick={() => setView(v.key)}
              >
                <span className="task-view-tab-label">{v.label}</span>
                <span className="task-view-tab-hint">{v.hint}</span>
              </button>
            ))}
          </div>

          <div className="task-tabs">
            {CATEGORY_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                className={`task-tab ${category === t.key ? "active" : ""}`}
                onClick={() => setTab(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {listErr && <p className="form-status err">✗ {listErr}</p>}

          <div className="editor-section">
            <div className="editor-section-head" style={{ cursor: "default" }}>
              <span>
                {view === "send" ? "Tasks you sent" : "Tasks sent to you"}{" "}
                <span className="editor-section-count">{tasks.length}</span>
              </span>
            </div>
            <div className="editor-section-body">
              {view === "receive" ? (
                <div className="task-sender-menu">
                  {senderGroups.map(([sender, list]) => (
                    <div className="task-sender-group" key={sender}>
                      <div className="task-sender-heading">
                        {sender} <span className="editor-section-count">{list.length}</span>
                      </div>
                      <div className="editor-list">
                        {list.map((t) => renderTaskItem(t, { showRespond: true }))}
                      </div>
                    </div>
                  ))}
                  {!tasks.length && !busy && <p className="auth-sub">Nothing's been sent to you here yet.</p>}
                </div>
              ) : (
                <>
                  <div className="editor-list">
                    {tasks.map((t) => renderTaskItem(t, { showRespond: false }))}
                    {!tasks.length && !busy && <p className="auth-sub">You haven't sent anything here yet.</p>}
                  </div>

                  <form onSubmit={submitTask} className="editor-add-form">
                    <div className="field">
                      <label>Title</label>
                      <input
                        required
                        value={form.title}
                        onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                        placeholder="What's this task about?"
                      />
                    </div>
                    <div className="field">
                      <label>Message (optional)</label>
                      <textarea
                        value={form.message}
                        onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                        placeholder="Details..."
                      />
                    </div>

                    {needsDeptSelect && !form.broadcastAll && (
                      <div className="field">
                        <label>{category === "own_dept" ? "Department" : "Send to department"}</label>
                        <select
                          required={!form.broadcastAll}
                          value={form.dept}
                          onChange={(e) => setForm((f) => ({ ...f, dept: e.target.value }))}
                        >
                          <option value="">Choose a department...</option>
                          {deptOptions.map((c) => (
                            <option key={c.slug} value={c.slug}>{c.code} — {c.name}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {(category === "other_dept" || category === "exam_cell" || category === "admin_task") && canBroadcast && (
                      <label className="task-checkbox-row">
                        <input
                          type="checkbox"
                          checked={form.broadcastAll}
                          onChange={(e) => setForm((f) => ({ ...f, broadcastAll: e.target.checked, dept: "" }))}
                        />
                        Send to All Departments / everyone
                      </label>
                    )}

                    <div className="field">
                      <label>Send to a specific person (optional)</label>
                      <input
                        type="email"
                        value={form.toUserEmail}
                        onChange={(e) => setForm((f) => ({ ...f, toUserEmail: e.target.value }))}
                        placeholder="name@example.com"
                      />
                    </div>

                    <DateChoiceField
                      label="Due date (optional)"
                      value={form.dueDate}
                      onChange={(v) => setForm((f) => ({ ...f, dueDate: v }))}
                    />

                    <AttachmentPicker
                      attachments={attachments}
                      onAdd={(a) => setAttachments((list) => [...list, a])}
                      onRemove={(idx) => setAttachments((list) => list.filter((_, i) => i !== idx))}
                    />

                    <button type="submit" className="btn btn-solid" disabled={submitting}>
                      {submitting ? "Sending..." : "Send task"}
                    </button>
                    {status && <p className={`form-status ${status.ok ? "ok" : "err"}`}>{status.ok ? "✓ " : "✗ "}{status.msg}</p>}
                  </form>
                </>
              )}
              {view === "receive" && status && (
                <p className={`form-status ${status.ok ? "ok" : "err"}`}>{status.ok ? "✓ " : "✗ "}{status.msg}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
