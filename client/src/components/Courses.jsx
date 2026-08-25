import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "./Reveal.jsx";
import courseData from "../data/courses.jsx";
import { api } from "../api.js";

// {count} in the title is replaced with courses.length so the headline
// stays accurate even as courses are added/removed from the database,
// while the wording around it stays fully editable from Customize.
const FALLBACK = {
  eyebrow: "DIPLOMA PROGRAMMES",
  title: "{count} trades, one campus",
  subtitle: "All programmes are AICTE-recognised, 3-year diploma courses with government-sanctioned fees."
};

export default function Courses({ courses }) {
  const [content, setContent] = useState(FALLBACK);

  useEffect(() => {
    api
      .getContentSection("courses")
      .then(({ fields }) => {
        if (!fields || !Object.keys(fields).length) return;
        setContent((c) => ({
          eyebrow: fields.eyebrow?.value || c.eyebrow,
          title: fields.title?.value || c.title,
          subtitle: fields.subtitle?.value || c.subtitle
        }));
      })
      .catch(() => {});
  }, []);

  return (
    <section className="courses" id="courses">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <div>
              <div className="eyebrow">{content.eyebrow}</div>
              <h2>{content.title.replace("{count}", courses.length)}</h2>
            </div>
            <p>{content.subtitle}</p>
          </div>
        </Reveal>
        <div className="course-grid">
          {courses.map((c, i) => {
            const s = courseData[c.code.toLowerCase()];
            const path = s?.path || "/#courses";
            const color = s ? `var(--${s.color})` : "var(--blue)";
            const tint = s?.tint || "rgba(43,76,126,.08)";
            return (
              <Reveal delay={i * 70} key={c.code} className="course-card" as="div">
                <Link to={path} className="course-card-inner" style={{ "--dept-color": color, "--dept-tint": tint }}>
                  <div className="course-card-icon">{s?.icon}</div>
                  <div className="course-code">{c.code}</div>
                  <h4>{c.name}</h4>
                  <p className="course-focus">{s?.focus || "A hands-on, industry-linked diploma."}</p>
                  <div className="course-meta">
                    <span>{c.duration}</span>
                    <span>Intake {c.intake}</span>
                  </div>
                  <span className="course-card-cta">View details →</span>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
