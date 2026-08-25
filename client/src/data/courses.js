import React from "react";

// Single source of truth for course content — used by the home page course
// grid, the navbar "Courses" dropdown, and each course's own detail page.
const courses = {
  cse: {
    code: "CSE",
    slug: "cse",
    path: "/courses/cse",
    name: "Computer Science & Engineering",
    duration: "3 Years",
    intake: 60,
    color: "coral",
    tint: "rgba(232,87,63,.08)",
    focus: "Software, algorithms, and systems thinking.",
    description:
      "The CSE diploma covers programming fundamentals, data structures, web and application development, databases, and networking — building toward real, deployable software skills rather than theory alone.",
    highlights: [
      "Programming in C, Python, and JavaScript",
      "Web development labs (frontend + backend)",
      "Database design and SQL",
      "Networking and operating systems fundamentals",
      "A capstone software project in the final year"
    ],
    icon: (
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none"><path d="M8 9l-4 3 4 3M16 9l4 3-4 3M13.5 6l-3 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
    )
  },
  me: {
    code: "ME",
    slug: "me",
    path: "/courses/me",
    name: "Mechanical Engineering",
    duration: "3 Years",
    intake: 60,
    color: "amber",
    tint: "rgba(232,163,61,.08)",
    focus: "Machines, thermodynamics, and manufacturing.",
    description:
      "The ME diploma covers machine design, thermodynamics, manufacturing processes, and CAD/CAM tools, with heavy workshop and lab time so graduates are shop-floor ready from day one.",
    highlights: [
      "Workshop practice on real machine tools",
      "Thermodynamics and fluid mechanics labs",
      "CAD/CAM and machine drawing",
      "Manufacturing processes and materials science",
      "Industrial training with recruiting partners"
    ],
    icon: (
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8"/><path d="M12 3v3M12 18v3M4.2 7.5l2.6 1.5M17.2 15l2.6 1.5M4.2 16.5l2.6-1.5M17.2 9l2.6-1.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
    )
  },
  etce: {
    code: "ETCE",
    slug: "etce",
    path: "/courses/etce",
    name: "Electronics & Telecommunication Engineering",
    duration: "3 Years",
    intake: 60,
    color: "teal",
    tint: "rgba(30,158,139,.08)",
    focus: "Circuits, signals, and communication systems.",
    description:
      "The ETCE diploma covers analog and digital electronics, communication systems, and embedded devices — pairing circuit theory with hands-on lab work on real hardware.",
    highlights: [
      "Analog and digital electronics labs",
      "Communication systems and signal processing",
      "Microprocessors and embedded systems",
      "PCB design and prototyping",
      "Telecom industry internships"
    ],
    icon: (
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none"><path d="M3 12h4l2-6 4 12 2-6h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
    )
  },
  ee: {
    code: "EE",
    slug: "ee",
    path: "/courses/ee",
    name: "Electrical Engineering",
    duration: "3 Years",
    intake: 60,
    color: "violet",
    tint: "rgba(124,92,191,.08)",
    focus: "Power systems, motors, and electrical design.",
    description:
      "The EE diploma covers power generation and distribution, electrical machines, and control systems, preparing graduates for utility, industrial, and installation roles.",
    highlights: [
      "Electrical machines and motor labs",
      "Power systems and distribution",
      "Control systems fundamentals",
      "Wiring, safety, and installation practice",
      "Site training with utility and industrial partners"
    ],
    icon: (
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none"><path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/></svg>
    )
  },
  ce: {
    code: "CE",
    slug: "ce",
    path: "/courses/ce",
    name: "Civil Engineering",
    duration: "3 Years",
    intake: 60,
    color: "green",
    tint: "rgba(63,125,88,.08)",
    focus: "Structures, materials, and site engineering.",
    description:
      "The CE diploma covers structural design, surveying, construction materials, and site management — combining classroom design work with field and lab practice.",
    highlights: [
      "Surveying and site practice",
      "Structural design and materials testing",
      "AutoCAD and building drawing",
      "Construction management basics",
      "Site visits and internships with builders"
    ],
    icon: (
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none"><path d="M4 21V9l8-5 8 5v12" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="M9 21v-6h6v6" stroke="currentColor" strokeWidth="1.8"/></svg>
    )
  }
};

export default courses;

// Array form, ordered for the staggered 3-then-2 grid and the nav dropdown.
export const courseList = [courses.cse, courses.me, courses.etce, courses.ee, courses.ce];
