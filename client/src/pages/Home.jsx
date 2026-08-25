import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../api.js";
import Hero from "../components/Hero.jsx";
import CampusLife from "../components/CampusLife.jsx";
import Approval from "../components/Approval.jsx";
import AboutUs from "../components/AboutUs.jsx";
import About from "../components/About.jsx";
import Highlights from "../components/Highlights.jsx";
import Courses from "../components/Courses.jsx";
import ExamDetails from "../components/ExamDetails.jsx";
import Gallery from "../components/Gallery.jsx";
import Placement from "../components/Placement.jsx";
import ContactAndMap from "../components/ContactAndMap.jsx";

// Local fallback data — used if the Express/MongoDB API isn't running yet,
// so the page still renders fully during frontend-only development.
const FALLBACK_STATS = [
  { label: "Campus Area", value: "3-Acre", color: "coral" },
  { label: "Students", value: "1000+", color: "amber" },
  { label: "Highest Package", value: "₹4 LPA", color: "teal" },
  { label: "Job Offers", value: "300+", color: "violet" },
  { label: "Recruiters", value: "70+", color: "green" },
  { label: "Legacy", value: "16+ Yrs", color: "blue" }
];

const FALLBACK_COURSES = [
  { code: "CSE", name: "Computer Science & Engineering", duration: "3 Years", intake: 60 },
  { code: "ME", name: "Mechanical Engineering", duration: "3 Years", intake: 60 },
  { code: "ETCE", name: "Electronics & Telecommunication", duration: "3 Years", intake: 60 },
  { code: "EE", name: "Electrical Engineering", duration: "3 Years", intake: 60 },
  { code: "CE", name: "Civil Engineering", duration: "3 Years", intake: 60 }
];

export default function Home() {
  const [stats, setStats] = useState(FALLBACK_STATS);
  const [courses, setCourses] = useState(FALLBACK_COURSES);
  const location = useLocation();

  useEffect(() => {
    api.getStats().then(setStats).catch(() => {});
    api.getCourses().then(setCourses).catch(() => {});
  }, []);

  // Handles nav links like "/#courses" — whether arriving from another
  // route or clicking an anchor while already on the home page.
  useEffect(() => {
    if (!location.hash) return;
    const el = document.querySelector(location.hash);
    if (el) {
      // slight delay so layout has settled before measuring scroll position
      setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 60);
    }
  }, [location]);

  return (
    <>
      <div id="top" />
      <Hero />
      <CampusLife />
      <Approval />
      <AboutUs />
      <About stats={stats} />
      <Highlights />
      <Courses courses={courses} />
      <ExamDetails />
      <Gallery />
      <Placement />
      <ContactAndMap />
    </>
  );
}
