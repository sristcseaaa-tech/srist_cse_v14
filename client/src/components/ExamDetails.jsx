import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "./Reveal.jsx";
import { examYearList } from "../data/examYears.js";
import { examCellApi } from "../examCellApi.js";

// Public Home-page summary of Exam Cell notices — entirely driven by
// whatever admins / exam_role accounts post from the Exam Cell editor.
// Shows nothing if there are no notices yet, so the section never clutters
// the homepage with placeholder content.
export default function ExamDetails() {
  const [notices, setNotices] = useState([]);

  useEffect(() => {
    examCellApi
      .getAll()
      .then(({ notices }) => setNotices(notices))
      .catch(() => {});
  }, []);

  if (!notices.length) return null;

  const latest = notices.slice(0, 6);

  return (
    <section className="exam-details" id="exam-cells">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <div>
              <div className="eyebrow">EXAM CELL</div>
              <h2>Exam Details</h2>
            </div>
            <p>Latest exam dates, room and floor allocations, and rules &amp; regulations — posted by the Exam Cell.</p>
          </div>
        </Reveal>

        <div className="exam-cell-grid">
          {latest.map((n) => (
            <Reveal key={n._id}>
              <div className="exam-cell-card">
                <div className="exam-cell-card-year">Year {n.year}</div>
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
              </div>
            </Reveal>
          ))}
        </div>

        <div className="exam-details-links">
          {examYearList.map((y) => (
            <Link key={y.slug} to={y.path} className="btn btn-glow">{y.label} Exam Cell →</Link>
          ))}
        </div>
      </div>
    </section>
  );
}
