import React, { useEffect, useState } from "react";
import Reveal from "./Reveal.jsx";
import { api } from "../api.js";

const FALLBACK = {
  eyebrow: "THE BEST POLYTECHNIC COLLEGE IN KOLKATA",
  title: "About Us",
  paragraph1:
    "Shree Ramkrishna Institute of Science and Technology, aka SRIST, is one of the best Polytechnic colleges in Kolkata. SRIST offers Polytechnic Diploma courses in various trades like Computer Science & Engineering (CSE), Mechanical Engineering (ME), Electrical Engineering (EE), Electronics and Telecommunication Engineering (ETCE), and Civil Engineering (CE).",
  paragraph2:
    "SRIST, also known as Shree Ramkrishna Institute of Science and Technology, is a Polytechnic Diploma college under the Swami Vivekananda Group of Institutes (SVGI). SRIST is approved by AICTE, Govt. of India, and affiliated to WBSCTVESD, Govt. of West Bengal."
};

export default function AboutUs() {
  const [content, setContent] = useState(FALLBACK);

  useEffect(() => {
    api
      .getContentSection("about")
      .then(({ fields }) => {
        if (!fields || !Object.keys(fields).length) return;
        setContent((c) => ({
          eyebrow: fields.eyebrow?.value || c.eyebrow,
          title: fields.title?.value || c.title,
          paragraph1: fields.paragraph1?.value || c.paragraph1,
          paragraph2: fields.paragraph2?.value || c.paragraph2
        }));
      })
      .catch(() => {});
  }, []);

  return (
    <section className="about-us" id="about">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <div>
              <div className="eyebrow">{content.eyebrow}</div>
              <h2>{content.title}</h2>
            </div>
          </div>
        </Reveal>
        <div className="about-us-grid">
          <Reveal className="about-us-card">
            <p>{content.paragraph1}</p>
          </Reveal>
          <Reveal className="about-us-card" delay={120}>
            <p>{content.paragraph2}</p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
