import React, { useEffect, useRef, useState } from "react";
import Reveal from "./Reveal.jsx";
import { api } from "../api.js";

const FALLBACK_HEAD = {
  eyebrow: "INSTITUTE AT A GLANCE",
  title: "SRIST, by the numbers",
  subtitle: "Live figures pulled from the institute & placement cell records in MongoDB."
};

const COLORS = { coral: "var(--coral)", amber: "var(--amber)", teal: "var(--teal)", violet: "var(--violet)", green: "var(--green)", blue: "var(--blue)" };

// Animates the leading number in a value like "1000+" or "₹4 LPA" once visible.
function CountUp({ value }) {
  const match = value.match(/(\d+)/);
  const ref = useRef(null);
  const [display, setDisplay] = useState(match ? value.replace(/\d+/, "0") : value);

  useEffect(() => {
    if (!match || !ref.current) return;
    const target = parseInt(match[1], 10);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const duration = 1200;
        const start = performance.now();
        function tick(now) {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          const current = Math.round(target * eased);
          setDisplay(value.replace(/\d+/, current));
          if (progress < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      },
      { threshold: 0.4 }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [value]);

  return <b ref={ref}>{display}</b>;
}

export default function About({ stats }) {
  const [head, setHead] = useState(FALLBACK_HEAD);

  useEffect(() => {
    api
      .getContentSection("glance")
      .then(({ fields }) => {
        if (!fields || !Object.keys(fields).length) return;
        setHead((c) => ({
          eyebrow: fields.eyebrow?.value || c.eyebrow,
          title: fields.title?.value || c.title,
          subtitle: fields.subtitle?.value || c.subtitle
        }));
      })
      .catch(() => {});
  }, []);

  return (
    <section className="about" id="glance">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <div>
              <div className="eyebrow">{head.eyebrow}</div>
              <h2>{head.title}</h2>
            </div>
            <p>{head.subtitle}</p>
          </div>
        </Reveal>
        <Reveal>
          <div className="about-grid">
            {stats.map((s) => (
              <div className="about-card" key={s.label} style={{ "--accent": COLORS[s.color] || COLORS.blue }}>
                <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 4, background: COLORS[s.color] || COLORS.blue }} />
                <CountUp value={s.value} />
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
