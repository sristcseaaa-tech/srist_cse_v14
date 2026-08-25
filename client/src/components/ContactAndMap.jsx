import React from "react";
import Reveal from "./Reveal.jsx";
import ContactForm from "./ContactForm.jsx";
import CollegeMap from "./CollegeMap.jsx";

export default function ContactAndMap() {
  return (
    <section className="contact-map" id="contact">
      <div id="location" />
      <div className="wrap">
        <Reveal>
          <div className="contact-map-grid">
            <ContactForm />
            <CollegeMap />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
