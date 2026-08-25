import React from "react";
import { Link, Navigate } from "react-router-dom";
import Reveal from "../components/Reveal.jsx";
import desks, { deskList } from "../data/desks.js";

export default function DeskPage({ slug }) {
  const desk = desks[slug];

  if (!desk) return <Navigate to="/" replace />;

  return (
    <div className="desk-page">
      <div className="wrap">
        <div className="desk-tabs">
          {deskList.map((d) => (
            <Link
              key={d.slug}
              to={d.path}
              className={`desk-tab ${d.slug === slug ? "active" : ""}`}
              style={{ "--c": `var(--${d.color})` }}
            >
              {d.role}'s Desk
            </Link>
          ))}
        </div>

        <Reveal>
          <div className="desk-card" style={{ "--c": `var(--${desk.color})` }}>
            <div className="desk-quote">&ldquo;</div>
            <div className="eyebrow" style={{ color: `var(--${desk.color})` }}>{desk.title.toUpperCase()}</div>

            <div className="desk-person">
              <img className="desk-avatar" src={desk.photo} alt={desk.name} style={{ borderColor: `var(--${desk.color})` }} />
              <div>
                <b>{desk.name}</b>
                <span>{desk.qualification}</span>
                <span className="desk-role">{desk.designation}</span>
              </div>
            </div>

            {desk.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </Reveal>

        <Link to="/" className="btn btn-solid desk-back">← Back to Home</Link>
      </div>
    </div>
  );
}
