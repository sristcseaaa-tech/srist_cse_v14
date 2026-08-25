import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { examYearList } from "../data/examYears.js";
import { examCellApi } from "../examCellApi.js";
import DateChoiceField from "../components/DateChoiceField.jsx";

function emptyForm() {
  return { title: "", examDate: "", customDate: false, time: "", roomNo: "", floor: "", rules: "" };
}

// Dedicated "Manage"-style editor for the Exam Cell section ONLY — an
// exam_role account should never see Gallery, About, or Campus Life editing
// controls, so this page (unlike Customize/DeptEditor) only ever renders
// the three exam-year tabs and the notice list/form below.
export default function ExamCellEditor() {
  const { user, token, loading, isLoggedIn } = useAuth();
  const isAdmin = !!user?.isAdmin;
  const isExamEditor = isAdmin || user?.role === "exam_role";

  // "all" is a virtual selection — it isn't one of the real exam-year values
  // stored on a notice, it just tells this page to show/post across every year.
  const [year, setYear] = useState(examYearList[0].year);
  const [notices, setNotices] = useState([]);
  const [loadErr, setLoadErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState(emptyForm());
  const [status, setStatus] = useState(null);
  const [addBusy, setAddBusy] = useState(false);

  function load(y) {
    setLoadErr(null);
    setBusy(true);
    const request = y === "all" ? examCellApi.getAll() : examCellApi.getYear(y);
    request
      .then(({ notices }) => setNotices(notices))
      .catch((err) => setLoadErr(err.message))
      .finally(() => setBusy(false));
  }

  useEffect(() => {
    if (year) load(year);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year]);

  if (!loading && !isLoggedIn) return <Navigate to="/sign-in" replace />;
  if (!loading && isLoggedIn && !isExamEditor) return <Navigate to="/" replace />;
  if (loading) return null;

  const yearInfo = examYearList.find((y) => y.year === year);

  async function submitNotice(e) {
    e.preventDefault();
    setStatus(null);
    setAddBusy(true);
    try {
      if (year === "all") {
        // Broadcast: post the same notice to every exam year, one request
        // per year (the API is scoped per-year, there's no bulk endpoint).
        const results = await Promise.all(
          examYearList.map((y) => examCellApi.addNotice(y.year, form, token))
        );
        const created = results.map((r) => r.notice);
        setNotices((list) => [...created, ...list]);
        setForm(emptyForm());
        setStatus({ ok: true, msg: `Exam notice posted to all ${examYearList.length} years.` });
      } else {
        const { notice } = await examCellApi.addNotice(year, form, token);
        setNotices((list) => [notice, ...list]);
        setForm(emptyForm());
        setStatus({ ok: true, msg: "Exam notice posted." });
      }
    } catch (err) {
      setStatus({ ok: false, msg: err.message });
    } finally {
      setAddBusy(false);
    }
  }

  async function removeNotice(id, noticeYear) {
    try {
      await examCellApi.deleteNotice(noticeYear || year, id, token);
      setNotices((list) => list.filter((n) => n._id !== id));
    } catch (err) {
      setStatus({ ok: false, msg: err.message });
    }
  }

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card editor-card">
          <div className="eyebrow" style={{ justifyContent: "center" }}>EXAM CELL EDITOR</div>
          <h2 className="auth-title">Exam Cell — {year === "all" ? "All Years" : yearInfo?.label}</h2>
          <p className="auth-sub">
            Add or remove exam notices (date, room, floor, rules &amp; regulations) for each year.
            Only admins and Exam Cell accounts can see this page.
          </p>

          <div className="field">
            <label>Year</label>
            <select value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="all">All Years</option>
              {examYearList.map((y) => (
                <option key={y.year} value={y.year}>{y.label}</option>
              ))}
            </select>
          </div>

          {loadErr && <p className="form-status err">✗ {loadErr}</p>}

          <div className="editor-section">
            <div className="editor-section-head" style={{ cursor: "default" }}>
              <span>Exam notices <span className="editor-section-count">{notices.length}</span></span>
            </div>
            <div className="editor-section-body">
              <div className="editor-list">
                {notices.map((n) => (
                  <div className="editor-list-item" key={n._id}>
                    <div className="editor-list-body">
                      <div className="editor-list-title">
                        {n.title}
                        {year === "all" && (
                          <span className="editor-section-count" style={{ marginLeft: 8 }}>
                            {examYearList.find((y) => y.year === n.year)?.label || `Year ${n.year}`}
                          </span>
                        )}
                      </div>
                      <div className="editor-list-sub">
                        {[n.examDate && `Date: ${n.examDate}`, n.time && `Time: ${n.time}`, n.roomNo && `Room: ${n.roomNo}`, n.floor && `Floor: ${n.floor}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                      {n.rules && <div className="editor-list-sub">Rules: {n.rules}</div>}
                    </div>
                    <button type="button" className="link-btn admin-delete-btn" onClick={() => removeNotice(n._id, n.year)}>Remove</button>
                  </div>
                ))}
                {!notices.length && !busy && <p className="auth-sub">No exam notices posted yet for {yearInfo?.label}.</p>}
              </div>

              <form onSubmit={submitNotice} className="editor-add-form">
                <div className="field">
                  <label>Exam / notice title</label>
                  <input required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. 1st Semester Theory Examination" />
                </div>
                {form.customDate ? (
                  <div className="field">
                    <label>Exam date (custom text)</label>
                    <input
                      value={form.examDate}
                      onChange={(e) => setForm((f) => ({ ...f, examDate: e.target.value }))}
                      placeholder="e.g. 22–24 Aug 2026"
                    />
                    <button
                      type="button"
                      className="link-btn date-mode-toggle"
                      onClick={() => setForm((f) => ({ ...f, customDate: false, examDate: "" }))}
                    >
                      Use calendar picker instead
                    </button>
                  </div>
                ) : (
                  <div className="field">
                    <DateChoiceField
                      label="Exam date"
                      value={form.examDate}
                      onChange={(v) => setForm((f) => ({ ...f, examDate: v }))}
                    />
                    <button
                      type="button"
                      className="link-btn date-mode-toggle"
                      onClick={() => setForm((f) => ({ ...f, customDate: true, examDate: "" }))}
                    >
                      Need a date range instead? Type it manually
                    </button>
                  </div>
                )}
                <div className="field">
                  <label>Time</label>
                  <input
                    type="time"
                    className="time-input"
                    value={form.time}
                    onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label>Room No</label>
                  <input value={form.roomNo} onChange={(e) => setForm((f) => ({ ...f, roomNo: e.target.value }))} placeholder="e.g. 204" />
                </div>
                <div className="field">
                  <label>Floor</label>
                  <input value={form.floor} onChange={(e) => setForm((f) => ({ ...f, floor: e.target.value }))} placeholder="e.g. 2nd Floor" />
                </div>
                <div className="field">
                  <label>Rules &amp; Regulations</label>
                  <textarea value={form.rules} onChange={(e) => setForm((f) => ({ ...f, rules: e.target.value }))} placeholder="Reporting time, admit card, prohibited items, etc." />
                </div>
                <button type="submit" className="btn btn-solid" disabled={addBusy}>
                  {addBusy ? "Posting..." : year === "all" ? "Post to all years" : "Post exam notice"}
                </button>
                {status && <p className={`form-status ${status.ok ? "ok" : "err"}`}>{status.ok ? "✓ " : "✗ "}{status.msg}</p>}
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
