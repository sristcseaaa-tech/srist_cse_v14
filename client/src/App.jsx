import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import BirthdayPrompt from "./components/BirthdayPrompt.jsx";
import ScrollToTop from "./components/ScrollToTop.jsx";
import BrandStyle from "./components/BrandStyle.jsx";
import Home from "./pages/Home.jsx";
import DeskPage from "./pages/DeskPage.jsx";
import CourseDetail from "./pages/CourseDetail.jsx";
import FacultyDirectory from "./pages/FacultyDirectory.jsx";
import SignIn from "./pages/SignIn.jsx";
import VerifyEmail from "./pages/VerifyEmail.jsx";
import LogOut from "./pages/LogOut.jsx";
import Customize from "./pages/Customize.jsx";
import Profile from "./pages/Profile.jsx";
import AdminUsers from "./pages/AdminUsers.jsx";
import DeptEditor from "./pages/DeptEditor.jsx";
import ExamCellYear from "./pages/ExamCellYear.jsx";
import ExamCellEditor from "./pages/ExamCellEditor.jsx";
import TaskCenter from "./pages/TaskCenter.jsx";
import { deskList } from "./data/desks.js";
import { courseList } from "./data/courses.jsx";
import { examYearList } from "./data/examYears.js";

export default function App() {
  return (
    <>
      <BrandStyle />
      <div className="bg-field" aria-hidden="true">
        <span></span><span></span><span></span><span></span><span></span>
      </div>
      <div className="spectrum-bar" />
      <ScrollToTop />
      <Navbar />
      <BirthdayPrompt />

      <Routes>
        <Route path="/" element={<Home />} />
        {deskList.map((d) => (
          <Route key={d.slug} path={d.path} element={<DeskPage slug={d.slug} />} />
        ))}
        {courseList.map((c) => (
          <Route key={c.slug} path={c.path} element={<CourseDetail slug={c.slug} />} />
        ))}
        {examYearList.map((y) => (
          <Route key={y.slug} path={y.path} element={<ExamCellYear slug={y.slug} />} />
        ))}
        <Route path="/exam-cell-editor" element={<ExamCellEditor />} />
        <Route path="/faculty" element={<FacultyDirectory />} />
        <Route path="/sign-in" element={<SignIn />} />
        <Route path="/log-in" element={<SignIn />} />
        {/* Self-service sign-up is gone — accounts are created by an admin
            from /admin/users now, so this old link just sends people to log in. */}
        <Route path="/signup" element={<Navigate to="/sign-in" replace />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/log-out" element={<LogOut />} />
        <Route path="/customize" element={<Customize />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/editor" element={<DeptEditor />} />
        <Route path="/tasks" element={<TaskCenter />} />
      </Routes>

      <Footer />
    </>
  );
}
