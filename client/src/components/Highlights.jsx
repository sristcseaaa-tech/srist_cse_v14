import React, { useEffect, useState } from "react";
import Reveal from "./Reveal.jsx";
import { api } from "../api.js";

// The three highlight cards themselves stay fixed here (icon/color per card);
// the section heading text is what's editable from the database, matching
// the "why" section fields set up in Customize.
const ITEMS = [
  {
    title: "Skill Based Education",
    colorKey: "card1Color",
    defaultColor: "#E8573F",
    icon: "🛠️",
    text: "Curriculum weighted toward hands-on lab hours and workshop practice, so every trade graduates job-ready."
  },
  {
    title: "Industry Institute Collaboration",
    colorKey: "card2Color",
    defaultColor: "#1E9E8B",
    icon: "🤝",
    text: "Active partnerships with recruiting companies shape guest lectures, live projects, and internships."
  },
  {
    title: "Student Centric Approach",
    colorKey: "card3Color",
    defaultColor: "#7C5CBF",
    icon: "🎯",
    text: "Small batch sizes and personal mentoring — the placement cell tracks every student by name."
  }
];

function hexToSoftBg(hex) {
  const h = /^#([0-9a-f]{6})$/i.test(hex) ? hex : "#7C5CBF";
  const r = parseInt(h.slice(1, 3), 16);
  const g = parseInt(h.slice(3, 5), 16);
  const b = parseInt(h.slice(5, 7), 16);
  return `rgba(${r},${g},${b},.12)`;
}

const FALLBACK = {
  eyebrow: "WHY SRIST",
  title: "What the diploma is built on",
  subtitle: "Three commitments that shape the classroom, the workshop floor, and the placement cell alike."
};

export default function Highlights() {
  const [content, setContent] = useState(FALLBACK);
  const [cardColors, setCardColors] = useState({});

  useEffect(() => {
    api
      .getContentSection("why")
      .then(({ fields }) => {
        if (!fields || !Object.keys(fields).length) return;
        setContent((c) => ({
          eyebrow: fields.eyebrow?.value || c.eyebrow,
          title: fields.title?.value || c.title,
          subtitle: fields.subtitle?.value || c.subtitle
        }));
        setCardColors({
          card1Color: fields.card1Color?.value,
          card2Color: fields.card2Color?.value,
          card3Color: fields.card3Color?.value
        });
      })
      .catch(() => {});
  }, []);

  return (
    <section className="highlights" id="why">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <div>
              <div className="eyebrow">{content.eyebrow}</div>
              <h2>{content.title}</h2>
            </div>
            <p>{content.subtitle}</p>
          </div>
        </Reveal>
        <div className="highlight-grid">
          {ITEMS.map((item, i) => {
            const color = cardColors[item.colorKey] || item.defaultColor;
            return (
              <Reveal delay={i * 120} key={item.title}>
                <div className="highlight-card">
                  <div style={{ position: "absolute", inset: "0 0 auto 0", height: 5, background: color }} />
                  <div className="highlight-icon" style={{ background: hexToSoftBg(color) }}>{item.icon}</div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
