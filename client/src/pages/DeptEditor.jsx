import React, { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { departmentApi } from "../departmentApi.js";
import { courseList } from "../data/courses.jsx";

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.readAsDataURL(file);
  });
}

// Student-year targeting offered on the Notice and Event forms.
const YEAR_OPTIONS = [
  { value: "all", label: "All Years" },
  { value: "1", label: "1st Year" },
  { value: "2", label: "2nd Year" },
  { value: "3", label: "3rd Year" }
];

export default function DeptEditor() {
  const { user, token, loading, isLoggedIn } = useAuth();

  // Admins may edit any department and can switch between them; a plain
  // editor is locked to the single department an admin assigned them.
  const isAdmin = !!user?.isAdmin;
  const editableDepts = isAdmin ? courseList.map((c) => c.slug) : [user?.editorDept].filter(Boolean);

  // Department options offered on the Notice/Event forms' own "Department"
  // menu — admins can target any single department or broadcast to all of
  // them; a plain editor can only ever post to the one department they're
  // assigned to (the server enforces this too, via requireDeptEditor).
  const deptMenuOptions = isAdmin
    ? [{ value: "all", label: "All Departments" }, ...courseList.map((c) => ({ value: c.slug, label: c.code }))]
    : [{ value: user?.editorDept || "", label: courseList.find((c) => c.slug === user?.editorDept)?.code || "My Department" }];

  const [dept, setDept] = useState(editableDepts[0] || "");
  const [data, setData] = useState({ faculty: [], notices: [], events: [] });
  const [loadErr, setLoadErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const [openSections, setOpenSections] = useState({ faculty: true, notices: false, events: false });
  const toggleSection = (key) => setOpenSections((s) => ({ ...s, [key]: !s[key] }));

  // ---- Add faculty form ----
  const [facForm, setFacForm] = useState({ name: "", role: "", subject: "", photo: null });
  const facFileRef = useRef(null);
  const [facStatus, setFacStatus] = useState(null);
  const [facBusy, setFacBusy] = useState(false);

  // ---- Add notice form ----
  const [noticeForm, setNoticeForm] = useState({
    title: "",
    body: "",
    targetDept: isAdmin ? "all" : editableDepts[0] || "",
    year: "all",
    image: null
  });
  const noticeFileRef = useRef(null);
  const [noticeStatus, setNoticeStatus] = useState(null);
  const [noticeBusy, setNoticeBusy] = useState(false);

  // ---- Add event form ----
  const [eventForm, setEventForm] = useState({
    title: "",
    description: "",
    image: null,
    targetDept: isAdmin ? "all" : editableDepts[0] || "",
    year: "all"
  });
  const eventFileRef = useRef(null);
  const [eventStatus, setEventStatus] = useState(null);
  const [eventBusy, setEventBusy] = useState(false);

  function load(d) {
    // "All Departments" has no single feed to fetch — faculty/notices/events
    // are always stored per-department, so just clear the lists and let the
    // add-forms below (each with their own Department menu) handle posting.
    if (!d || d === "all") {
      setData({ faculty: [], notices: [], events: [] });
      return;
    }
    setLoadErr(null);
    setBusy(true);
    departmentApi
      .get(d)
      .then(setData)
      .catch((err) => setLoadErr(err.message))
      .finally(() => setBusy(false));
  }

  useEffect(() => {
    if (dept) load(dept);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dept]);

  useEffect(() => {
    if (!dept && editableDepts.length) setDept(editableDepts[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!loading && !isLoggedIn) return <Navigate to="/sign-in" replace />;
  if (!loading && isLoggedIn && !isAdmin && user?.role !== "editor") return <Navigate to="/" replace />;
  if (loading) return null;

  const course = courseList.find((c) => c.slug === dept);

  async function submitFaculty(e) {
    e.preventDefault();
    setFacStatus(null);
    setFacBusy(true);
    try {
      const { faculty } = await departmentApi.addFaculty(dept, facForm, token);
      setData((d) => ({ ...d, faculty: [...d.faculty, faculty] }));
      setFacForm({ name: "", role: "", subject: "", photo: null });
      if (facFileRef.current) facFileRef.current.value = "";
      setFacStatus({ ok: true, msg: "Faculty member added." });
    } catch (err) {
      setFacStatus({ ok: false, msg: err.message });
    } finally {
      setFacBusy(false);
    }
  }

  async function handleFacPhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      setFacForm((f) => ({ ...f, photo: dataUrl }));
    } catch (err) {
      setFacStatus({ ok: false, msg: err.message });
    }
  }

  async function removeFaculty(id) {
    try {
      await departmentApi.deleteFaculty(dept, id, token);
      setData((d) => ({ ...d, faculty: d.faculty.filter((f) => f._id !== id) }));
    } catch (err) {
      setFacStatus({ ok: false, msg: err.message });
    }
  }

  function resetNoticeForm() {
    setNoticeForm({
      title: "",
      body: "",
      targetDept: isAdmin ? "all" : editableDepts[0] || "",
      year: "all",
      image: null
    });
    if (noticeFileRef.current) noticeFileRef.current.value = "";
  }

  async function handleNoticePhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      setNoticeForm((f) => ({ ...f, image: dataUrl }));
    } catch (err) {
      setNoticeStatus({ ok: false, msg: err.message });
    }
  }

  async function submitNotice(e) {
    e.preventDefault();
    setNoticeStatus(null);
    setNoticeBusy(true);
    try {
      const { title, body, targetDept, year, image } = noticeForm;
      const payload = { title, body, year, image };
      if (targetDept === "all") {
        // Broadcast: post the same notice to every department, one request
        // per dept (the API is scoped per-dept, there's no bulk endpoint).
        const results = await Promise.all(
          courseList.map((c) => departmentApi.addNotice(c.slug, payload, token))
        );
        // Only splice the copy for the department currently being viewed
        // into the visible list — the others were still posted, just to
        // pages we're not looking at right now.
        const mine = results.find((r, i) => courseList[i].slug === dept)?.notice;
        if (mine) setData((d) => ({ ...d, notices: [mine, ...d.notices] }));
        resetNoticeForm();
        setNoticeStatus({ ok: true, msg: `Notice posted to all ${courseList.length} departments.` });
      } else {
        const { notice } = await departmentApi.addNotice(targetDept, payload, token);
        if (targetDept === dept) setData((d) => ({ ...d, notices: [notice, ...d.notices] }));
        resetNoticeForm();
        setNoticeStatus({ ok: true, msg: "Notice posted." });
      }
    } catch (err) {
      setNoticeStatus({ ok: false, msg: err.message });
    } finally {
      setNoticeBusy(false);
    }
  }

  async function removeNotice(id) {
    try {
      await departmentApi.deleteNotice(dept, id, token);
      setData((d) => ({ ...d, notices: d.notices.filter((n) => n._id !== id) }));
    } catch (err) {
      setNoticeStatus({ ok: false, msg: err.message });
    }
  }

  async function handleEventImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      setEventForm((f) => ({ ...f, image: dataUrl }));
    } catch (err) {
      setEventStatus({ ok: false, msg: err.message });
    }
  }

  function resetEventForm() {
    setEventForm({
      title: "",
      description: "",
      image: null,
      targetDept: isAdmin ? "all" : editableDepts[0] || "",
      year: "all"
    });
    if (eventFileRef.current) eventFileRef.current.value = "";
  }

  async function submitEvent(e) {
    e.preventDefault();
    setEventStatus(null);
    setEventBusy(true);
    try {
      const { title, description, image, targetDept, year } = eventForm;
      const payload = { title, description, image, year };
      if (targetDept === "all") {
        // Broadcast: post the same event to every department, one request
        // per dept (the API is scoped per-dept, there's no bulk endpoint).
        const results = await Promise.all(
          courseList.map((c) => departmentApi.addEvent(c.slug, payload, token))
        );
        const mine = results.find((r, i) => courseList[i].slug === dept)?.event;
        if (mine) setData((d) => ({ ...d, events: [mine, ...d.events] }));
        resetEventForm();
        setEventStatus({ ok: true, msg: `Event posted to all ${courseList.length} departments.` });
      } else {
        const { event } = await departmentApi.addEvent(targetDept, payload, token);
        if (targetDept === dept) setData((d) => ({ ...d, events: [event, ...d.events] }));
        resetEventForm();
        setEventStatus({ ok: true, msg: "Event added." });
      }
    } catch (err) {
      setEventStatus({ ok: false, msg: err.message });
    } finally {
      setEventBusy(false);
    }
  }

  async function removeEvent(id) {
    try {
      await departmentApi.deleteEvent(dept, id, token);
      setData((d) => ({ ...d, events: d.events.filter((ev) => ev._id !== id) }));
    } catch (err) {
      setEventStatus({ ok: false, msg: err.message });
    }
  }

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card editor-card">
          <div className="eyebrow" style={{ justifyContent: "center" }}>DEPARTMENT EDITOR</div>
          <h2 className="auth-title">
            {course ? `Editing: ${course.name}` : "Department editor"}
          </h2>
          <p className="auth-sub">
            {isAdmin
              ? "As an admin you can edit any department's page."
              : "You can edit faculty, notices, and events for your assigned department."}
          </p>

          {isAdmin && editableDepts.length > 1 && (
            <div className="field">
              <label>Department</label>
              <select value={dept} onChange={(e) => setDept(e.target.value)}>
                <option value="all">All Departments</option>
                {courseList.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.code} — {c.name}</option>
                ))}
              </select>
            </div>
          )}

          {loadErr && <p className="form-status err">✗ {loadErr}</p>}

          {dept === "all" && (
            <p className="auth-sub">
              Viewing All Departments — faculty and existing notices/events are per-department, so
              pick a specific department above to see them. The forms below can still post to a
              single department or broadcast to all of them, using their own Department menu.
            </p>
          )}

          {/* ---------- Faculty (dept-specific — hidden while "All Departments" is selected) ---------- */}
          {dept !== "all" && (
          <div className="editor-section">
            <button type="button" className="editor-section-head" onClick={() => toggleSection("faculty")}>
              <span>Faculty <span className="editor-section-count">{data.faculty.length}</span></span>
              <span className={`editor-chevron ${openSections.faculty ? "open" : ""}`}>▾</span>
            </button>
            {openSections.faculty && (
              <div className="editor-section-body">
                <div className="editor-list">
                  {data.faculty.map((f) => (
                    <div className="editor-list-item" key={f._id}>
                      <div className="editor-list-avatar">
                        {f.photo ? <img src={f.photo} alt="" /> : <span>{(f.name || "?").charAt(0).toUpperCase()}</span>}
                      </div>
                      <div className="editor-list-body">
                        <div className="editor-list-title">{f.name}</div>
                        <div className="editor-list-sub">{[f.role, f.subject].filter(Boolean).join(" · ")}</div>
                      </div>
                      <button type="button" className="link-btn admin-delete-btn" onClick={() => removeFaculty(f._id)}>Remove</button>
                    </div>
                  ))}
                  {!data.faculty.length && !busy && <p className="auth-sub">No faculty added yet.</p>}
                </div>

                <form onSubmit={submitFaculty} className="editor-add-form">
                  <div className="field">
                    <label>Faculty name</label>
                    <input required value={facForm.name} onChange={(e) => setFacForm((f) => ({ ...f, name: e.target.value }))} placeholder="Full name" />
                  </div>
                  <div className="field">
                    <label>Role / designation</label>
                    <input value={facForm.role} onChange={(e) => setFacForm((f) => ({ ...f, role: e.target.value }))} placeholder="e.g. Assistant Professor, HOD" />
                  </div>
                  <div className="field">
                    <label>Subject(s)</label>
                    <input value={facForm.subject} onChange={(e) => setFacForm((f) => ({ ...f, subject: e.target.value }))} placeholder="e.g. Data Structures, DBMS" />
                  </div>
                  <div className="field">
                    <label>Photo (optional)</label>
                    <input ref={facFileRef} type="file" accept="image/*" onChange={handleFacPhoto} />
                  </div>
                  <button type="submit" className="btn btn-solid" disabled={facBusy}>{facBusy ? "Adding..." : "Add faculty member"}</button>
                  {facStatus && <p className={`form-status ${facStatus.ok ? "ok" : "err"}`}>{facStatus.ok ? "✓ " : "✗ "}{facStatus.msg}</p>}
                </form>
              </div>
            )}
          </div>
          )}

          {/* ---------- Notices ---------- */}
          <div className="editor-section">
            <button type="button" className="editor-section-head" onClick={() => toggleSection("notices")}>
              <span>Notices <span className="editor-section-count">{data.notices.length}</span></span>
              <span className={`editor-chevron ${openSections.notices ? "open" : ""}`}>▾</span>
            </button>
            {openSections.notices && (
              <div className="editor-section-body">
                <div className="editor-list">
                  {data.notices.map((n) => (
                    <div className="editor-list-item" key={n._id}>
                      {n.image && (
                        <div className="editor-list-avatar editor-list-avatar-square">
                          <img src={n.image} alt="" />
                        </div>
                      )}
                      <div className="editor-list-body">
                        <div className="editor-list-title">
                          {n.title}
                          {n.year && n.year !== "all" && (
                            <span className="editor-section-count" style={{ marginLeft: 8 }}>
                              {YEAR_OPTIONS.find((y) => y.value === n.year)?.label || `Year ${n.year}`}
                            </span>
                          )}
                        </div>
                        {n.body && <div className="editor-list-sub">{n.body}</div>}
                      </div>
                      <button type="button" className="link-btn admin-delete-btn" onClick={() => removeNotice(n._id)}>Remove</button>
                    </div>
                  ))}
                  {!data.notices.length && !busy && <p className="auth-sub">No notices posted yet.</p>}
                </div>

                <form onSubmit={submitNotice} className="editor-add-form">
                  <div className="field">
                    <label>Notice title</label>
                    <input required value={noticeForm.title} onChange={(e) => setNoticeForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Semester exam schedule" />
                  </div>
                  <div className="field">
                    <label>Details (optional)</label>
                    <textarea value={noticeForm.body} onChange={(e) => setNoticeForm((f) => ({ ...f, body: e.target.value }))} placeholder="Notice details..." />
                  </div>
                  <div className="field">
                    <label>Department</label>
                    <select
                      value={noticeForm.targetDept}
                      onChange={(e) => setNoticeForm((f) => ({ ...f, targetDept: e.target.value }))}
                      disabled={deptMenuOptions.length < 2}
                    >
                      {deptMenuOptions.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Year</label>
                    <select
                      value={noticeForm.year}
                      onChange={(e) => setNoticeForm((f) => ({ ...f, year: e.target.value }))}
                    >
                      {YEAR_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Photo (optional)</label>
                    <input ref={noticeFileRef} type="file" accept="image/*" onChange={handleNoticePhoto} />
                  </div>
                  <button type="submit" className="btn btn-solid" disabled={noticeBusy}>
                    {noticeBusy ? "Posting..." : noticeForm.targetDept === "all" ? "Post to all departments" : "Post notice"}
                  </button>
                  {noticeStatus && <p className={`form-status ${noticeStatus.ok ? "ok" : "err"}`}>{noticeStatus.ok ? "✓ " : "✗ "}{noticeStatus.msg}</p>}
                </form>
              </div>
            )}
          </div>

          {/* ---------- Events ---------- */}
          <div className="editor-section">
            <button type="button" className="editor-section-head" onClick={() => toggleSection("events")}>
              <span>Events <span className="editor-section-count">{data.events.length}</span></span>
              <span className={`editor-chevron ${openSections.events ? "open" : ""}`}>▾</span>
            </button>
            {openSections.events && (
              <div className="editor-section-body">
                <div className="editor-list">
                  {data.events.map((ev) => (
                    <div className="editor-list-item" key={ev._id}>
                      <div className="editor-list-avatar editor-list-avatar-square">
                        {ev.image ? <img src={ev.image} alt="" /> : <span>🖼</span>}
                      </div>
                      <div className="editor-list-body">
                        <div className="editor-list-title">
                          {ev.title}
                          {ev.year && ev.year !== "all" && (
                            <span className="editor-section-count" style={{ marginLeft: 8 }}>
                              {YEAR_OPTIONS.find((y) => y.value === ev.year)?.label || `Year ${ev.year}`}
                            </span>
                          )}
                        </div>
                        {ev.description && <div className="editor-list-sub">{ev.description}</div>}
                      </div>
                      <button type="button" className="link-btn admin-delete-btn" onClick={() => removeEvent(ev._id)}>Remove</button>
                    </div>
                  ))}
                  {!data.events.length && !busy && <p className="auth-sub">No events added yet.</p>}
                </div>

                <form onSubmit={submitEvent} className="editor-add-form">
                  <div className="field">
                    <label>Event title</label>
                    <input required value={eventForm.title} onChange={(e) => setEventForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Annual Tech Fest" />
                  </div>
                  <div className="field">
                    <label>Description (optional)</label>
                    <textarea value={eventForm.description} onChange={(e) => setEventForm((f) => ({ ...f, description: e.target.value }))} placeholder="What's it about..." />
                  </div>
                  <div className="field">
                    <label>Event image</label>
                    <input ref={eventFileRef} type="file" accept="image/*" onChange={handleEventImage} />
                  </div>
                  <div className="field">
                    <label>Department</label>
                    <select
                      value={eventForm.targetDept}
                      onChange={(e) => setEventForm((f) => ({ ...f, targetDept: e.target.value }))}
                      disabled={deptMenuOptions.length < 2}
                    >
                      {deptMenuOptions.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Year</label>
                    <select
                      value={eventForm.year}
                      onChange={(e) => setEventForm((f) => ({ ...f, year: e.target.value }))}
                    >
                      {YEAR_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </div>
                  <button type="submit" className="btn btn-solid" disabled={eventBusy}>
                    {eventBusy ? "Adding..." : eventForm.targetDept === "all" ? "Post to all departments" : "Add event"}
                  </button>
                  {eventStatus && <p className={`form-status ${eventStatus.ok ? "ok" : "err"}`}>{eventStatus.ok ? "✓ " : "✗ "}{eventStatus.msg}</p>}
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
