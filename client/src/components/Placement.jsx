import React, { useEffect, useState } from "react";
import Reveal from "./Reveal.jsx";
import { api } from "../api.js";

const FALLBACK = {
  eyebrow: "RECRUITING PARTNERS",
  title: "Where SRIST graduates land",
  subtitle: "70+ recruiters visit campus each year across core engineering, IT, and manufacturing.",
  row1Image: "/assets/logos/row1.png",
  row2Image: "/assets/logos/row2.png",
  row3Image: "/assets/logos/row3.png"
};

// Static per-row metadata that doesn't change from Customize (direction of
// scroll + the alt text listing the companies in that strip). The actual
// image src for each row comes from `content` below, so an admin can swap
// any strip's picture from Customize → Placement / Recruiters.
const ROW_META = [
  { key: "row1Image", reverse: false, names: "Wipro, Reliance Communications, Polycab, Pinnacle, Oracle, Infosys, Indus Net Technologies, Indian Navy" },
  { key: "row2Image", reverse: true, names: "HCL, IBM, HNG, Hilti, Exactlly, Eaton, Earth Technologies, Cognizant" },
  { key: "row3Image", reverse: false, names: "Arden Group, American Megatrends, Accenture, ZCOMS, SS Dee Aluminium, TCS, Wipro, Reliance Communications" }
];

export default function Placement() {
  const [content, setContent] = useState(FALLBACK);

  useEffect(() => {
    api
      .getContentSection("placement")
      .then(({ fields }) => {
        if (!fields || !Object.keys(fields).length) return;
        setContent((c) => ({
          eyebrow: fields.eyebrow?.value || c.eyebrow,
          title: fields.title?.value || c.title,
          subtitle: fields.subtitle?.value || c.subtitle,
          row1Image: fields.row1Image?.value || c.row1Image,
          row2Image: fields.row2Image?.value || c.row2Image,
          row3Image: fields.row3Image?.value || c.row3Image
        }));
      })
      .catch(() => {});
  }, []);

  return (
    <section className="placement" id="placement">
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
        <div className="logo-marquee">
          {ROW_META.map((row) => (
            <div className={`marquee-row ${row.reverse ? "reverse" : ""}`} key={row.key}>
              <div className="marquee-track">
                <img src={content[row.key]} alt={row.names} />
                <img src={content[row.key]} alt="" aria-hidden="true" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
