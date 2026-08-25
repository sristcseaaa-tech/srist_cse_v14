import React, { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import { examYearList, examYearBySlug } from "../data/examYears.js";
import { examCellApi } from "../examCellApi.js";

export default function ExamCellYear({ slug }) {
  const yearInfo = examYearBySlug(slug);
  const [notices, setNotices] = useState([]);
  const [loadErr, setLoadErr] = useState(null);
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    if (!yearInfo) return;
    setBusy(true);
    setLoadErr(null);
    examCellApi
      .getYear(yearInfo.year)
      .then(({ notices }) => setNotices(notices))
      .catch((err) => setLoadErr(err.message))
      .finally(() => setBusy(false));
  }, [yearInfo]);

  if (!yearInfo) return <Navigate to="/" replace />;

  return (
    <div className="desk-page">
      <div className="wrap">
        <div className="desk-tabs">
          {examYearList.map((y) => (
            <Link
              key={y.slug}
              to={y.path}
              className={`desk-tab ${y.slug === slug ? "active" : ""}`}
              style={{ "--c": "var(--coral)" }}
            >
              {y.label}
            </Link>
          ))}
        </div>

        <Reveal>
          <div className="section-head" style={{ marginBottom: 24 }}>
            <div>
              <div className="eyebrow">EXAM CELL</div>
              <h2>{yearInfo.label} — Exam Notices</h2>
            </div>
            <p>Exam date, room number, floor, and rules &amp; regulations for {yearInfo.label.toLowerCase()} students.</p>
          </div>
        </Reveal>

        {loadErr && <p className="form-status err">✗ {loadErr}</p>}
        {!busy && !loadErr && !notices.length && (
          <p className="auth-sub">No exam notices have been posted for {yearInfo.label.toLowerCase()} yet. Please check back soon.</p>
        )}

        <div className="exam-cell-grid">
          {notices.map((n) => (
            <Reveal key={n._id}>
              <div className="exam-cell-card">
                <div className="exam-cell-card-title">{n.title}</div>
                <div className="exam-cell-card-meta">
                  {n.examDate && (
                    <div className="exam-cell-meta-item">
                      <span className="exam-cell-meta-label">Exam Date</span>
                      <span className="exam-cell-meta-value">{n.examDate}</span>
                    </div>
                  )}
                  {n.time && (
                    <div className="exam-cell-meta-item">
                      <span className="exam-cell-meta-label">Time</span>
                      <span className="exam-cell-meta-value">{n.time}</span>
                    </div>
                  )}
                  {n.roomNo && (
                    <div className="exam-cell-meta-item">
                      <span className="exam-cell-meta-label">Room No</span>
                      <span className="exam-cell-meta-value">{n.roomNo}</span>
                    </div>
                  )}
                  {n.floor && (
                    <div className="exam-cell-meta-item">
                      <span className="exam-cell-meta-label">Floor</span>
                      <span className="exam-cell-meta-value">{n.floor}</span>
                    </div>
                  )}
                </div>
                {n.rules && (
                  <div className="exam-cell-rules">
                    <div className="exam-cell-rules-label">Rules &amp; Regulations</div>
                    <p>{n.rules}</p>
                  </div>
                )}
              </div>
            </Reveal>
          ))}
        </div>

        <Link to="/" className="btn btn-solid desk-back">← Back to Home</Link>
      </div>
    </div>
  );
}
