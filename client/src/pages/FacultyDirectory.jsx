import React, { useEffect, useMemo, useState } from "react";
import Reveal from "../components/Reveal.jsx";
import { courseList } from "../data/courses.jsx";
import { facultyApi } from "../facultyApi.js";

export default function FacultyDirectory() {
  const [faculty, setFaculty] = useState([]);
  const [loadErr, setLoadErr] = useState(null);
  const [busy, setBusy] = useState(true);
  const [activeDept, setActiveDept] = useState("all");

  useEffect(() => {
    setBusy(true);
    setLoadErr(null);
    facultyApi
      .getAll()
      .then(({ faculty }) => setFaculty(faculty))
      .catch((err) => setLoadErr(err.message))
      .finally(() => setBusy(false));
  }, []);

  const visible = useMemo(
    () => (activeDept === "all" ? faculty : faculty.filter((f) => f.dept === activeDept)),
    [faculty, activeDept]
  );

  function courseFor(dept) {
    return courseList.find((c) => c.slug === dept);
  }

  return (
    <div className="desk-page">
      <div className="wrap">
        <Reveal>
          <div className="section-head" style={{ marginBottom: 20 }}>
            <div>
              <div className="eyebrow">OUR TEAM</div>
              <h2>Faculty Directory</h2>
            </div>
            <p>Meet the faculty across every department at SRIST.</p>
          </div>
        </Reveal>

        <div className="desk-tabs">
          <button
            type="button"
            className={`desk-tab ${activeDept === "all" ? "active" : ""}`}
            style={{ "--c": "var(--coral)" }}
            onClick={() => setActiveDept("all")}
          >
            All Departments
          </button>
          {courseList.map((c) => (
            <button
              key={c.slug}
              type="button"
              className={`desk-tab ${activeDept === c.slug ? "active" : ""}`}
              style={{ "--c": `var(--${c.color})` }}
              onClick={() => setActiveDept(c.slug)}
            >
              {c.code}
            </button>
          ))}
        </div>

        {loadErr && <p className="form-status err">✗ {loadErr}</p>}
        {!busy && !loadErr && !visible.length && (
          <p className="auth-sub">No faculty members have been added yet{activeDept !== "all" ? " for this department" : ""}.</p>
        )}

        <div className="faculty-directory-grid">
          {visible.map((f) => {
            const course = courseFor(f.dept);
            return (
              <Reveal key={f._id}>
                <div className="faculty-card" style={course ? { "--c": `var(--${course.color})` } : undefined}>
                  <div className="faculty-card-photo">
                    {f.photo ? (
                      <img src={f.photo} alt={f.name} />
                    ) : (
                      <span>{(f.name || "?").trim().charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="faculty-card-body">
                    <div className="faculty-card-name">{f.name}</div>
                    {f.role && <div className="faculty-card-role">{f.role}</div>}
                    {f.subject && <div className="faculty-card-subject">{f.subject}</div>}
                    {course && <div className="faculty-card-dept">{course.code} — {course.name}</div>}
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </div>
  );
}
