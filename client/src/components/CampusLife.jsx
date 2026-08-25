import React, { useEffect, useState } from "react";
import Reveal from "./Reveal.jsx";
import { api } from "../api.js";

const FALLBACK = {
  eyebrow: "CAMPUS LIFE",
  title: "A day in the life at SRIST",
  subtitle: "Labs, classrooms, the field, and the cafeteria — a real day on campus."
};

const SLIDES = [
  { src: "/assets/campus-life/life-01-hands-on-engineering.jpg", icon: "⚙️", title: "Hands-on Engineering", sub: "for Real World Solutions" },
  { src: "/assets/campus-life/life-02-smart-classroom-design-thinking.jpg", icon: "💡", title: "Smart Classrooms", sub: "for Smarter Learning" },
  { src: "/assets/campus-life/life-03-football-on-ground.jpg", icon: "🏃", title: "On the Ground,", sub: "Beyond the Classroom" },
  { src: "/assets/campus-life/life-04-cafeteria-1.jpg", icon: "🍽️", title: "Cafeteria", sub: "Good Food, Great Conversations" },
  { src: "/assets/campus-life/life-05-lab-microscope.jpg", icon: "🧪", title: "Hands-on Learning", sub: "in the Lab" },
  { src: "/assets/campus-life/life-06-smart-classroom-ai.jpg", icon: "📘", title: "Smart Classrooms", sub: "for Better Learning" },
  { src: "/assets/campus-life/life-07-sports-fitness.jpg", icon: "🏃", title: "Sports & Fitness", sub: "for All-Round Growth" },
  { src: "/assets/campus-life/life-08-cafeteria-2.jpg", icon: "🍽️", title: "Cafeteria", sub: "Good Food, Great Conversations" }
];

// Continuous horizontal auto-slide, same mechanic as the recruiter logo marquee:
// the track is duplicated once and animated with CSS from 0 to -50%, looping seamlessly.
export default function CampusLife() {
  const [content, setContent] = useState(FALLBACK);

  useEffect(() => {
    api
      .getContentSection("campuslife")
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
    <section className="campus-life" id="campus-life">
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

        <Reveal>
          <div className="life-marquee-row">
            <div className="life-marquee-track">
              {[...SLIDES, ...SLIDES].map((s, i) => (
                <div className="life-card" key={s.src + i}>
                  <img src={s.src} alt={`${s.title} ${s.sub}`} loading={i < 8 ? "eager" : "lazy"} />
                  <div className="slide-caption">
                    <span className="slide-icon">{s.icon}</span>
                    <div>
                      <b>{s.title}</b>
                      <span>{s.sub}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
