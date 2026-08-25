import React, { useEffect, useState } from "react";
import Reveal from "./Reveal.jsx";
import { api } from "../api.js";

// Fallback tiles — used for any item that doesn't have a database-uploaded
// image yet. Edit captions/images for these six items (or add more) from
// Customize → Gallery, using keys item1Caption/item1Image ... item6Caption/item6Image.
const DEFAULT_ITEMS = [
  { caption: "Annual Tech Fest", color: "var(--coral)" },
  { caption: "Freshers' Welcome", color: "var(--teal)" },
  { caption: "Industry Guest Lecture", color: "var(--violet)" },
  { caption: "Sports Day", color: "var(--amber)" },
  { caption: "Republic Day Celebration", color: "var(--green)" },
  { caption: "Placement Drive on Campus", color: "var(--blue)" }
];

export default function Gallery() {
  const [items, setItems] = useState(DEFAULT_ITEMS);

  useEffect(() => {
    api
      .getContentSection("gallery")
      .then(({ fields }) => {
        if (!fields || !Object.keys(fields).length) return;
        setItems((current) =>
          current.map((item, i) => {
            const n = i + 1;
            const caption = fields[`item${n}Caption`]?.value;
            const image = fields[`item${n}Image`]?.value;
            return {
              ...item,
              caption: caption || item.caption,
              image: image || null
            };
          })
        );
      })
      .catch(() => {});
  }, []);

  return (
    <section className="gallery" id="gallery">
      <div className="wrap">
        <Reveal>
          <div className="section-head">
            <div>
              <div className="eyebrow">CAMPUS LIFE</div>
              <h2>Gallery</h2>
            </div>
            <p>A look at life on campus, category by category.</p>
          </div>
        </Reveal>

        <div className="gallery-grid">
          {items.map((item, i) => (
            <Reveal key={item.caption + i} delay={i * 60} className="gallery-tile">
              <div
                className="gallery-tile-inner"
                style={item.image ? { backgroundImage: `url(${item.image})`, backgroundSize: "cover", backgroundPosition: "center" } : { background: item.color }}
              >
                <span>{item.caption}</span>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
