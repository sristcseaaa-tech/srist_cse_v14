import React from "react";
import Reveal from "./Reveal.jsx";

// Generic accreditation-style seal icons — not the official AICTE/WBSCTVESD
// emblems (those are trademarked government marks). Swap the <span className="approval-badge">
// contents for an <img> pointing at the real logo files once you have them
// (e.g. /assets/logos/aicte.png, /assets/logos/wbsctvesd.png).
const BODIES = [
  {
    short: "AICTE",
    full: "All India Council for Technical Education",
    color: "var(--coral)",
    href: "https://aicte.gov.in/"
  },
  {
    short: "WBSCTVESD",
    full: "West Bengal State Council of Technical & Vocational Education and Skill Development (Technical Education Division)",
    color: "var(--teal)",
    href: "https://webscte.co.in/"
  }
];

export default function Approval() {
  return (
    <section className="approval" id="approval">
      <div className="wrap">
        <Reveal>
          <div className="approval-inner">
            <div className="eyebrow" style={{ justifyContent: "center" }}>THE BEST POLYTECHNIC COLLEGE IN KOLKATA</div>
            <h2>Shree Ramkrishna Institute of Science and Technology (SRIST)</h2>
            <p className="approval-tag">The Best Polytechnic College in Kolkata</p>

            <div className="approval-bodies">
              <span className="approval-label">Approval Bodies</span>
              <div className="approval-chips">
                {BODIES.map((b) => (
                  <a
                    className="approval-chip"
                    key={b.short}
                    style={{ "--c": b.color }}
                    href={b.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="approval-badge" style={{ borderColor: b.color, color: b.color }}>
                      {b.short.slice(0, 2)}
                    </span>
                    <span className="approval-chip-text">
                      <b>{b.short}</b>
                      <span>{b.full}</span>
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
