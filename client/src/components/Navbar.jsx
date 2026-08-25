import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { deskList } from "../data/desks.js";
import { courseList } from "../data/courses.jsx";
import { examYearList } from "../data/examYears.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { api } from "../api.js";

// logoImage stays as a legacy single-logo fallback for older saved content.
// logoImageLight / logoImageDark let the admin upload a different mark for
// each site mode (e.g. a dark wordmark on light backgrounds, a light/white
// wordmark once "dark" mode is on) from Customize → Navbar.
const FALLBACK = {
  logoImage: "/assets/srist-logo.png",
  logoImageLight: "",
  logoImageDark: "",
  applyButtonText: "Apply Now",
  backgroundColor: "",
  textColor: ""
};

export default function Navbar() {
  const [aboutOpen, setAboutOpen] = useState(false);
  const [coursesOpen, setCoursesOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isLoggedIn, user } = useAuth();
  const { mode } = useTheme();
  const [content, setContent] = useState(FALLBACK);

  useEffect(() => {
    api
      .getContentSection("navbar")
      .then(({ fields }) => {
        if (!fields || !Object.keys(fields).length) return;
        setContent((c) => ({
          logoImage: fields.logoImage?.value || c.logoImage,
          logoImageLight: fields.logoImageLight?.value || "",
          logoImageDark: fields.logoImageDark?.value || "",
          applyButtonText: fields.applyButtonText?.value || c.applyButtonText,
          backgroundColor: fields.backgroundColor?.value || "",
          textColor: fields.textColor?.value || ""
        }));
      })
      .catch(() => {});
  }, []);

  // Pick the logo for the current site mode; fall back to the other mode's
  // logo, then to the legacy single logoImage field, then to the shipped asset.
  const activeLogo =
    (mode === "dark" ? content.logoImageDark : content.logoImageLight) ||
    content.logoImageLight ||
    content.logoImageDark ||
    content.logoImage;

  function closeAll() {
    setAboutOpen(false);
    setCoursesOpen(false);
    setTaskOpen(false);
    setManageOpen(false);
    setMobileOpen(false);
  }

  const isExamEditor = user?.isAdmin || user?.role === "exam_role";

  // Editor / Admin / Exam Cell accounts are staff, not prospective-student
  // visitors — they land straight on their management tools, so the
  // marketing sections (About, Campus Life, Why SRIST, Gallery, Placement)
  // stay out of their way. Everyone else (logged out, or a normal "user"
  // account) still sees the full public menu.
  const isStaff = !!(user?.isAdmin || user?.role === "editor" || user?.role === "exam_role");

  return (
    <nav
      className="navbar"
      style={{
        ...(content.backgroundColor ? { background: content.backgroundColor } : {}),
        ...(content.textColor ? { color: content.textColor } : {})
      }}
    >
      <div className="wrap nav-inner">
        <Link to="/" className="brand" onClick={closeAll}>
          <img src={activeLogo} alt="SRIST logo" className="brand-logo" />
        </Link>

        <button
          className={`nav-burger ${mobileOpen ? "open" : ""}`}
          aria-label="Toggle menu"
          onClick={() => setMobileOpen((o) => !o)}
        >
          <span></span><span></span><span></span>
        </button>

        <div className={`nav-links ${mobileOpen ? "mobile-open" : ""}`}>
          <Link to="/" className="nav-home" onClick={closeAll}>Home</Link>

          {!isStaff && (
            <div
              className="nav-dropdown"
              onMouseEnter={() => setAboutOpen(true)}
              onMouseLeave={() => setAboutOpen(false)}
            >
              <button className="nav-dropdown-trigger" onClick={() => setAboutOpen((o) => !o)}>
                About <span className="caret">▾</span>
              </button>
              {aboutOpen && (
                <div className="nav-dropdown-menu">
                  <Link to="/#about" onClick={closeAll}>About Us</Link>
                  {deskList.map((d) => (
                    <Link key={d.slug} to={d.path} onClick={closeAll}>
                      {d.role}'s Desk
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {!isStaff && <Link to="/#campus-life" onClick={closeAll}>Campus Life</Link>}

          <div
            className="nav-dropdown"
            onMouseEnter={() => setCoursesOpen(true)}
            onMouseLeave={() => setCoursesOpen(false)}
          >
            <button className="nav-dropdown-trigger" onClick={() => setCoursesOpen((o) => !o)}>
              Departments <span className="caret">▾</span>
            </button>
            {coursesOpen && (
              <div className="nav-dropdown-menu nav-dropdown-menu-dept" data-label="DEPARTMENTS">
                <Link to="/#courses" onClick={closeAll} className="nav-dept-link nav-dept-link-all">
                  <span className="nav-dept-code nav-dept-code-all">All</span>
                  <span className="nav-dept-text">
                    <span className="nav-dept-name">All Departments</span>
                    <span className="nav-dept-sub">Browse every course</span>
                  </span>
                </Link>
                <div className="nav-dropdown-divider" />
                {courseList.map((c) => (
                  <Link
                    key={c.slug}
                    to={c.path}
                    onClick={closeAll}
                    className="nav-dept-link"
                    style={{ "--c": `var(--${c.color})` }}
                  >
                    <span className="nav-dept-code">{c.code}</span>
                    <span className="nav-dept-text">
                      <span className="nav-dept-name">{c.name}</span>
                      <span className="nav-dept-sub">{c.duration} · Intake {c.intake}</span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link to="/faculty" onClick={closeAll}>Faculty</Link>

          {/* Exam Cells is staff-only now — guests (not logged in) and plain
              "user" accounts don't get exam-notice access, only editor /
              exam_role / admin accounts do (same group as isStaff below).
              Plain link now (no dropdown), renamed to "Exam_Conduct". */}
          {isStaff && (
            <Link to={examYearList[0]?.path || "/"} onClick={closeAll}>Exam_Conduct</Link>
          )}
          {isStaff && isExamEditor && (
            <Link to="/exam-cell-editor" onClick={closeAll}>Customize Exam</Link>
          )}

          {/* Task Center — internal communication/task submission between
              normal users, department editors, and admins. Logged-in
              accounts of any role get this; guests don't. */}
          {isLoggedIn && (
            <div
              className="nav-dropdown"
              onMouseEnter={() => setTaskOpen(true)}
              onMouseLeave={() => setTaskOpen(false)}
            >
              <button className="nav-dropdown-trigger" onClick={() => setTaskOpen((o) => !o)}>
                Task <span className="caret">▾</span>
              </button>
              {taskOpen && (
                <div className="nav-dropdown-menu nav-dropdown-menu-dept" data-label="TASK CENTER">
                  <Link to="/tasks?view=send&cat=own_dept" onClick={closeAll} className="nav-dept-link nav-dept-link-all">
                    <span className="nav-dept-code nav-dept-code-all">↑</span>
                    <span className="nav-dept-text">
                      <span className="nav-dept-name">Send a task</span>
                      <span className="nav-dept-sub">Submit to a receiver</span>
                    </span>
                  </Link>
                  <Link to="/tasks?view=receive&cat=own_dept" onClick={closeAll} className="nav-dept-link nav-dept-link-all">
                    <span className="nav-dept-code nav-dept-code-all">↓</span>
                    <span className="nav-dept-text">
                      <span className="nav-dept-name">Received tasks</span>
                      <span className="nav-dept-sub">Grouped by sender</span>
                    </span>
                  </Link>
                </div>
              )}
            </div>
          )}

          {!isStaff && <Link to="/#why" onClick={closeAll}>Why SRIST</Link>}
          {!isStaff && <Link to="/#gallery" onClick={closeAll}>Gallery</Link>}
          {/* Placement is staff-only too now, same rule as Exam Cells. */}
          {isStaff && <Link to="/#placement" onClick={closeAll}>Placement</Link>}

          {(user?.isAdmin || user?.role === "editor") && (
            <div
              className="nav-dropdown"
              onMouseEnter={() => setManageOpen(true)}
              onMouseLeave={() => setManageOpen(false)}
            >
              <button className="nav-dropdown-trigger" onClick={() => setManageOpen((o) => !o)}>
                Manage <span className="caret">▾</span>
              </button>
              {manageOpen && (
                <div className="nav-dropdown-menu">
                  {/* Customize (Gallery / About / Campus Life / every homepage
                      section) and Admin (accounts) stay admin-only. The
                      Exam Cell editor lives under the Exam Cells dropdown
                      itself (as "Customize Exam"), not here. */}
                  {user?.isAdmin && <Link to="/customize" onClick={closeAll}>Customize</Link>}
                  {user?.isAdmin && <Link to="/admin/users" onClick={closeAll}>Admin</Link>}
                  {(user?.isAdmin || user?.role === "editor") && (
                    <Link to="/editor" onClick={closeAll}>Editor</Link>
                  )}
                </div>
              )}
            </div>
          )}

          {isLoggedIn ? (
            <div className="nav-account">
              <Link to="/profile" className="nav-avatar-link" onClick={closeAll} title={user?.name || "Profile"}>
                {user?.profileImage ? (
                  <img src={user.profileImage} alt="" className="nav-avatar" />
                ) : (
                  <span className="nav-avatar nav-avatar-fallback">
                    {(user?.name || "?").trim().charAt(0).toUpperCase()}
                  </span>
                )}
              </Link>
              <Link to="/log-out" className="nav-logout-btn" onClick={closeAll}>
                <span className="nav-logout-icon" aria-hidden="true">⏻</span> Log Out
              </Link>
            </div>
          ) : (
            <Link to="/sign-in" onClick={closeAll}>Office In</Link>
          )}

          <Link to="/#contact" className="btn btn-solid nav-apply-mobile" onClick={closeAll}>
            {content.applyButtonText}
          </Link>
        </div>

        <Link to="/#contact" className="btn btn-solid nav-apply-desktop">
          {content.applyButtonText}
        </Link>
      </div>
    </nav>
  );
}
