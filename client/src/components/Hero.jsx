import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

// Fallback copy — used until the database has content, or if the API call fails.
const FALLBACK = {
  eyebrow: "SHREE RAMKRISHNA INSTITUTE OF SCIENCE & TECHNOLOGY",
  titleLine1: "Build. Test. Create.",
  titleLine2: "Innovation & Praxis.",
  lead:
    "Hands-on engineering education in advanced labs, smart classrooms and a placement cell that treats every student's outcome as the real scorecard — not just the prospectus.",
  backgroundImage: "/assets/campus-building.png",
  accentColor: "#E8573F"
};

// "This week at SRIST" is a dynamic list — any number of items — stored as
// one JSON field (hero.weekNotes) so the admin can add/remove notes freely
// from Customize instead of being locked to exactly three.
const FALLBACK_NOTES = [
  { text: "Robotics lab open house — Fri", color: "#E8573F" },
  { text: "Placement drive: 3 companies — Mon", color: "#1E9E8B" },
  { text: "Inter-college sports meet — Sat", color: "#7C5CBF" }
];

function parseNotes(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length) return parsed;
  } catch {
    // not valid JSON yet — ignore and fall back
  }
  return null;
}

export default function Hero() {
  const [content, setContent] = useState(FALLBACK);
  const [notes, setNotes] = useState(FALLBACK_NOTES);

  useEffect(() => {
    api
      .getContentSection("hero")
      .then(({ fields }) => {
        if (!fields || !Object.keys(fields).length) return; // nothing saved yet — keep fallback
        setContent((c) => ({
          eyebrow: fields.eyebrow?.value ?? c.eyebrow,
          titleLine1: fields.titleLine1?.value ?? c.titleLine1,
          titleLine2: fields.titleLine2?.value ?? c.titleLine2,
          lead: fields.lead?.value ?? c.lead,
          backgroundImage: fields.backgroundImage?.value ?? c.backgroundImage,
          accentColor: fields.accentColor?.value ?? c.accentColor
        }));
        const parsed = fields.weekNotes?.value ? parseNotes(fields.weekNotes.value) : null;
        if (parsed) setNotes(parsed);
      })
      .catch(() => {
        // API/DB not reachable — the fallback copy above is already showing.
      });
  }, []);

  return (
    <header className="hero">
      <div
        className="hero-bg"
        style={{
          backgroundImage: `linear-gradient(rgba(10,22,38,.72), rgba(10,22,38,.82)), url(${content.backgroundImage})`
        }}
      />
      <div className="wrap">
        <div className="hero-text">
          <div className="eyebrow">{content.eyebrow}</div>
          <h1>
            {content.titleLine1}
            <br />
            <span className="grad" style={{ color: content.accentColor }}>
              {content.titleLine2}
            </span>
          </h1>
          <p className="lead">{content.lead}</p>
          <div className="hero-actions">
            <Link to="/#contact" className="btn btn-glow">Apply Now →</Link>
            <Link to="/#courses" className="btn btn-solid" style={{ background: "transparent", color: "#fff" }}>
              Explore Courses
            </Link>
          </div>
          <div className="hero-meta">
            <div><b>1000+</b>Students</div>
            <div><b>70+</b>Recruiters</div>
            <div><b>16+ Yrs</b>Legacy</div>
          </div>
        </div>
      </div>

      {/* Floating weekly-events card — straddles the boundary into the next section */}
      <div className="wrap hero-float-wrap">
        <div className="hero-card">
          <h3>This week at SRIST</h3>
          <ul>
            {notes.map((n, i) => (
              <li key={i}>
                <span className="dot" style={{ background: n.color || "var(--coral)" }}></span>
                {n.text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </header>
  );
}
