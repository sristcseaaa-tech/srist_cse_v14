import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { deskList } from "../data/desks.js";
import { api } from "../api.js";
import { useTheme } from "../context/ThemeContext.jsx";

const COURSES = [
  "Computer Science & Engineering",
  "Mechanical Engineering",
  "Electronics & Telecommunication",
  "Electrical Engineering",
  "Civil Engineering"
];

const SOCIALS = [
  { label: "Facebook", href: "#", icon: "f" },
  { label: "Instagram", href: "#", icon: "◎" },
  { label: "LinkedIn", href: "#", icon: "in" },
  { label: "YouTube", href: "#", icon: "▶" }
];

const FALLBACK = {
  brandText:
    "Shree Ramkrishna Institute of Science and Technology — a AICTE-approved, WBSCTVESD-affiliated Polytechnic college in Kolkata, under the Swami Vivekananda Group of Institutes (SVGI).",
  address: "Shree Ramkrishna Institute of Science and Technology,\nDakshin Gobindapur, Rajpur Sonarpur,\nKolkata, West Bengal 700145",
  phone: "+91-XX-XXXX-XXXX",
  email: "info@srist.in",
  logoImage: "/assets/srist-logo.png",
  logoImageLight: "",
  logoImageDark: ""
};

export default function Footer() {
  const [content, setContent] = useState(FALLBACK);
  const { mode } = useTheme();

  useEffect(() => {
    api
      .getContentSection("footer")
      .then(({ fields }) => {
        if (!fields || !Object.keys(fields).length) return;
        setContent((c) => ({
          brandText: fields.brandText?.value || c.brandText,
          address: fields.address?.value || c.address,
          phone: fields.phone?.value || c.phone,
          email: fields.email?.value || c.email,
          logoImage: fields.logoImage?.value || c.logoImage,
          logoImageLight: fields.logoImageLight?.value || "",
          logoImageDark: fields.logoImageDark?.value || ""
        }));
      })
      .catch(() => {});
  }, []);

  const activeLogo =
    (mode === "dark" ? content.logoImageDark : content.logoImageLight) ||
    content.logoImageLight ||
    content.logoImageDark ||
    content.logoImage;

  return (
    <footer>
      <div className="wrap footer-grid">
        <div className="footer-col footer-brand">
          <img src={activeLogo} alt="SRIST logo" className="footer-logo" />
          <p>{content.brandText}</p>
          <div className="footer-socials">
            {SOCIALS.map((s) => (
              <a key={s.label} href={s.href} aria-label={s.label} className="footer-social">{s.icon}</a>
            ))}
          </div>
        </div>

        <div className="footer-col">
          <h4>Quick Links</h4>
          <Link to="/">Home</Link>
          <Link to="/#about">About Us</Link>
          <Link to="/#campus-life">Campus Life</Link>
          <Link to="/#why">Why SRIST</Link>
          <Link to="/#gallery">Gallery</Link>
          <Link to="/#placement">Placement</Link>
        </div>

        <div className="footer-col">
          <h4>Programmes</h4>
          {COURSES.map((c) => (
            <Link key={c} to="/#courses">{c}</Link>
          ))}
        </div>

        <div className="footer-col">
          <h4>Leadership</h4>
          {deskList.map((d) => (
            <Link key={d.slug} to={d.path}>{d.role}'s Desk</Link>
          ))}
          <h4 className="footer-subhead">Approved By</h4>
          <span className="footer-static">AICTE, Govt. of India</span>
          <span className="footer-static">WBSCTVESD, Govt. of West Bengal</span>
        </div>

        <div className="footer-col">
          <h4>Contact Info</h4>
          <p className="footer-address">
            {content.address.split("\n").map((line, i) => (
              <React.Fragment key={i}>
                {line}
                <br />
              </React.Fragment>
            ))}
          </p>
          <p className="footer-static">Phone: {content.phone}</p>
          <p className="footer-static">Email: {content.email}</p>
          <Link to="/#contact" className="btn btn-glow footer-apply">Apply Now →</Link>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="wrap footer-bottom-inner">
          <div>© {new Date().getFullYear()} SRIST — Shree Ramkrishna Institute of Science &amp; Technology. All rights reserved.</div>
          <div>Built with React, Express &amp; MongoDB</div>
        </div>
      </div>
    </footer>
  );
}
