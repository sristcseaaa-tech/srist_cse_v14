import React, { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import courses, { courseList } from "../data/courses.jsx";
import { departmentApi } from "../departmentApi.js";

export default function CourseDetail({ slug }) {
  const course = courses[slug];

  const [deptData, setDeptData] = useState({ faculty: [], notices: [], events: [] });

  useEffect(() => {
    if (!slug) return;
    departmentApi.get(slug).then(setDeptData).catch(() => {});
  }, [slug]);

  if (!course) return <Navigate to="/" replace />;

  return (
    <div className="desk-page">
      <div className="wrap">
        <div className="desk-tabs">
          {courseList.map((c) => (
            <Link
              key={c.slug}
              to={c.path}
              className={`desk-tab ${c.slug === slug ? "active" : ""}`}
              style={{ "--c": `var(--${c.color})` }}
            >
              {c.code}
            </Link>
          ))}
        </div>

        <Reveal>
          <div className="desk-card course-detail-card" style={{ "--c": `var(--${course.color})` }}>
            <div className="course-detail-icon" style={{ background: course.tint, color: `var(--${course.color})` }}>
              {course.icon}
            </div>
            <div className="course-code">{course.code}</div>
            <h2>{course.name}</h2>
            <p className="course-detail-focus">{course.focus}</p>

            <div className="course-detail-meta">
              <div><b>{course.duration}</b><span>Duration</span></div>
              <div><b>{course.intake}</b><span>Intake</span></div>
              <div><b>AICTE</b><span>Recognised</span></div>
            </div>

            <p>{course.description}</p>

            <h4 className="course-detail-subhead">What you'll study</h4>
            <ul className="course-detail-list">
              {course.highlights.map((h) => (
                <li key={h}><span className="dot" style={{ background: `var(--${course.color})` }}></span>{h}</li>
              ))}
            </ul>

            <Link to="/#contact" className="btn btn-glow">Apply for {course.code} →</Link>
          </div>
        </Reveal>

        {(!!deptData.notices.length || !!deptData.faculty.length || !!deptData.events.length) && (
          <Reveal>
            <div className="dept-extra">
              {!!deptData.notices.length && (
                <div className="dept-block">
                  <h4 className="course-detail-subhead">Notices</h4>
                  <div className="dept-notice-list">
                    {deptData.notices.map((n) => (
                      <div className="dept-notice" key={n._id}>
                        <div className="dept-notice-title">{n.title}</div>
                        {n.body && <div className="dept-notice-body">{n.body}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!!deptData.faculty.length && (
                <div className="dept-block">
                  <h4 className="course-detail-subhead">Faculty</h4>
                  <div className="dept-faculty-grid">
                    {deptData.faculty.map((f) => (
                      <div className="dept-faculty-card" key={f._id}>
                        <div className="dept-faculty-avatar">
                          {f.photo ? <img src={f.photo} alt={f.name} /> : <span>{(f.name || "?").charAt(0).toUpperCase()}</span>}
                        </div>
                        <div className="dept-faculty-name">{f.name}</div>
                        {f.role && <div className="dept-faculty-role">{f.role}</div>}
                        {f.subject && <div className="dept-faculty-subject">{f.subject}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!!deptData.events.length && (
                <div className="dept-block">
                  <h4 className="course-detail-subhead">Events</h4>
                  <div className="dept-events-grid">
                    {deptData.events.map((ev) => (
                      <div className="dept-event-card" key={ev._id}>
                        {ev.image && <img src={ev.image} alt={ev.title} className="dept-event-img" />}
                        <div className="dept-event-title">{ev.title}</div>
                        {ev.description && <div className="dept-event-desc">{ev.description}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Reveal>
        )}

        <Link to="/#courses" className="btn btn-solid desk-back">← Back to All Courses</Link>
      </div>
    </div>
  );
}
