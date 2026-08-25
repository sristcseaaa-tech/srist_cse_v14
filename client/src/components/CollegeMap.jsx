import React from "react";

const ADDRESS = "Shree Ramkrishna Institute of Science and Technology, Dakshin Gobindapur, Rajpur Sonarpur, Kolkata, West Bengal 700145";
const MAP_EMBED_SRC = `https://www.google.com/maps?q=${encodeURIComponent(ADDRESS)}&output=embed`;
const MAP_DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ADDRESS)}`;

// Content-only (no <section> wrapper) — rendered inside ContactAndMap.jsx
// as the right column, alongside the contact form.
export default function CollegeMap() {
  return (
    <div className="map-box">
      <div className="eyebrow">FIND US</div>
      <h3 className="split-title">Visit our campus</h3>
      <p className="map-address">{ADDRESS}</p>
      <div className="map-frame">
        <iframe
          title="SRIST campus location on Google Maps"
          src={MAP_EMBED_SRC}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
        <a className="btn btn-glow map-directions" href={MAP_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer">
          Get Directions →
        </a>
      </div>
    </div>
  );
}
