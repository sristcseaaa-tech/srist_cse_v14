import React, { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { contentApi } from "../contentApi.js";

// Sections available in the editor. Each is wired into its matching live
// component (BrandStyle.jsx, Navbar.jsx, Hero.jsx, AboutUs.jsx, CampusLife.jsx,
// About.jsx, Highlights.jsx, Courses.jsx, Gallery.jsx, Placement.jsx,
// Footer.jsx) by field key — see the fallback objects at the top of those
// files for the exact key names each one reads. Every section on the
// homepage — and the navbar/footer that appear on every other page — is
// covered here, so nothing on the live site is stuck un-editable.
const SECTIONS = [
  { key: "theme", label: "Theme (dark/light)" },
  { key: "brand", label: "Brand Colors (site-wide)" },
  { key: "navbar", label: "Navbar & Logo" },
  { key: "hero", label: "Hero (homepage banner)" },
  { key: "about", label: "About Us" },
  { key: "campuslife", label: "Campus Life" },
  { key: "glance", label: "Institute at a Glance" },
  { key: "why", label: "Why SRIST" },
  { key: "courses", label: "Diploma Programmes" },
  { key: "gallery", label: "Gallery" },
  { key: "placement", label: "Placement / Recruiters" },
  { key: "footer", label: "Footer" }
];

// ---------------------------------------------------------------------
// The exact fields each live component reads (see FALLBACK objects in
// Hero.jsx, Navbar.jsx, etc). These are always shown in Customize, in
// this order, EVEN IF the database has nothing saved for them yet —
// that's what guarantees "backgroundImage" (etc.) is always sitting
// there ready to upload into, instead of an admin having to guess the
// right key and accidentally creating an unrelated field (like "j")
// that no component actually reads, so nothing changes on the live site.
const SECTION_TEMPLATES = {
  theme: [{ key: "mode", label: "Site mode", type: "text", value: "light" }],
  brand: [
    { key: "coral", label: "Primary accent (coral)", type: "color", value: "#E8573F" },
    { key: "amber", label: "Secondary accent (amber)", type: "color", value: "#E8A33D" },
    { key: "teal", label: "Accent (teal)", type: "color", value: "#1E9E8B" },
    { key: "violet", label: "Accent (violet)", type: "color", value: "#7C5CBF" },
    { key: "blue", label: "Accent (blue)", type: "color", value: "#2B4C7E" },
    { key: "green", label: "Accent (green)", type: "color", value: "#3F7D58" },
    { key: "ink", label: "Heading / text ink color", type: "color", value: "#16253D" }
  ],
  navbar: [
    { key: "logoImageLight", label: "Logo — light mode", type: "image", value: "/assets/srist-logo.png" },
    { key: "logoImageDark", label: "Logo — dark mode", type: "image", value: "/assets/srist-logo.png" },
    { key: "applyButtonText", label: "Apply button text", type: "text", value: "Apply Now" },
    { key: "backgroundColor", label: "Background color (blank = default)", type: "color", value: "" },
    { key: "textColor", label: "Text color (blank = default)", type: "color", value: "" }
  ],
  hero: [
    { key: "eyebrow", label: "Eyebrow text", type: "text", value: "SHREE RAMKRISHNA INSTITUTE OF SCIENCE & TECHNOLOGY" },
    { key: "titleLine1", label: "Title — line 1", type: "text", value: "Build. Test. Create." },
    { key: "titleLine2", label: "Title — line 2 (accent)", type: "text", value: "Innovation & Praxis." },
    { key: "lead", label: "Paragraph", type: "textarea", value: "Hands-on engineering education in advanced labs, smart classrooms and a placement cell that treats every student's outcome as the real scorecard — not just the prospectus." },
    { key: "backgroundImage", label: "Background image (the homepage building photo)", type: "image", value: "/assets/campus-building.png" },
    { key: "accentColor", label: "Accent color", type: "color", value: "#E8573F" },
    { key: "weekNotes", label: "This week at SRIST — notes", type: "textarea", value: "[]" }
  ],
  about: [
    { key: "eyebrow", label: "Eyebrow text", type: "text", value: "THE BEST POLYTECHNIC COLLEGE IN KOLKATA" },
    { key: "title", label: "Heading", type: "text", value: "About Us" },
    { key: "paragraph1", label: "Paragraph 1", type: "textarea", value: "Shree Ramkrishna Institute of Science and Technology, aka SRIST, is one of the best Polytechnic colleges in Kolkata. SRIST offers Polytechnic Diploma courses in various trades like Computer Science & Engineering (CSE), Mechanical Engineering (ME), Electrical Engineering (EE), Electronics and Telecommunication Engineering (ETCE), and Civil Engineering (CE)." },
    { key: "paragraph2", label: "Paragraph 2", type: "textarea", value: "SRIST, also known as Shree Ramkrishna Institute of Science and Technology, is a Polytechnic Diploma college under the Swami Vivekananda Group of Institutes (SVGI). SRIST is approved by AICTE, Govt. of India, and affiliated to WBSCTVESD, Govt. of West Bengal." }
  ],
  campuslife: [
    { key: "eyebrow", label: "Eyebrow text", type: "text", value: "CAMPUS LIFE" },
    { key: "title", label: "Heading", type: "text", value: "A day in the life at SRIST" },
    { key: "subtitle", label: "Subtitle", type: "textarea", value: "Labs, classrooms, the field, and the cafeteria — a real day on campus." }
  ],
  glance: [
    { key: "eyebrow", label: "Eyebrow text", type: "text", value: "INSTITUTE AT A GLANCE" },
    { key: "title", label: "Heading", type: "text", value: "SRIST, by the numbers" },
    { key: "subtitle", label: "Subtitle", type: "textarea", value: "Live figures pulled from the institute & placement cell records in MongoDB." }
  ],
  why: [
    { key: "eyebrow", label: "Eyebrow text", type: "text", value: "WHY SRIST" },
    { key: "title", label: "Heading", type: "text", value: "What the diploma is built on" },
    { key: "subtitle", label: "Subtitle", type: "textarea", value: "Three commitments that shape the classroom, the workshop floor, and the placement cell alike." },
    { key: "card1Color", label: "Card 1 color (Skill Based Education)", type: "color", value: "#E8573F" },
    { key: "card2Color", label: "Card 2 color (Industry Collaboration)", type: "color", value: "#1E9E8B" },
    { key: "card3Color", label: "Card 3 color (Student Centric Approach)", type: "color", value: "#7C5CBF" }
  ],
  courses: [
    { key: "eyebrow", label: "Eyebrow text", type: "text", value: "DIPLOMA PROGRAMMES" },
    { key: "title", label: "Heading (use {count} for the live course count)", type: "text", value: "{count} trades, one campus" },
    { key: "subtitle", label: "Subtitle", type: "textarea", value: "All programmes are AICTE-recognised, 3-year diploma courses with government-sanctioned fees." }
  ],
  gallery: (() => {
    const captions = ["Annual Tech Fest", "Freshers' Welcome", "Industry Guest Lecture", "Sports Day", "Republic Day Celebration", "Placement Drive on Campus"];
    return [1, 2, 3, 4, 5, 6].flatMap((n) => [
      { key: `item${n}Caption`, label: `Item ${n} caption`, type: "text", value: captions[n - 1] },
      { key: `item${n}Image`, label: `Item ${n} image`, type: "image", value: "" }
    ]);
  })(),
  placement: [
    { key: "eyebrow", label: "Eyebrow text", type: "text", value: "RECRUITING PARTNERS" },
    { key: "title", label: "Heading", type: "text", value: "Where SRIST graduates land" },
    { key: "subtitle", label: "Subtitle", type: "textarea", value: "70+ recruiters visit campus each year across core engineering, IT, and manufacturing." },
    { key: "row1Image", label: "Recruiter logo strip — row 1", type: "image", value: "/assets/logos/row1.png" },
    { key: "row2Image", label: "Recruiter logo strip — row 2", type: "image", value: "/assets/logos/row2.png" },
    { key: "row3Image", label: "Recruiter logo strip — row 3", type: "image", value: "/assets/logos/row3.png" }
  ],
  footer: [
    { key: "brandText", label: "Brand paragraph", type: "textarea", value: "Shree Ramkrishna Institute of Science and Technology — a AICTE-approved, WBSCTVESD-affiliated Polytechnic college in Kolkata, under the Swami Vivekananda Group of Institutes (SVGI)." },
    { key: "address", label: "Address (use \\n for line breaks)", type: "textarea", value: "Shree Ramkrishna Institute of Science and Technology,\nDakshin Gobindapur, Rajpur Sonarpur,\nKolkata, West Bengal 700145" },
    { key: "phone", label: "Phone", type: "text", value: "+91-XX-XXXX-XXXX" },
    { key: "email", label: "Email", type: "text", value: "info@srist.in" },
    { key: "logoImageLight", label: "Logo — light mode", type: "image", value: "/assets/srist-logo.png" },
    { key: "logoImageDark", label: "Logo — dark mode", type: "image", value: "/assets/srist-logo.png" }
  ]
};

// Combine the fixed template for a section with whatever's actually saved
// in the database: the template guarantees every real, wired field is
// always present (with the exact key the live component reads) and in a
// stable order; any DB value for that key overrides the template default.
// Old/unrelated saved keys (e.g. a stray manually-typed field from before)
// are intentionally left out of what's shown — there's no way to create
// one any more, and showing one would just be visual clutter that does
// nothing on the live site.
function mergeWithTemplate(section, saved) {
  const template = SECTION_TEMPLATES[section] || [];
  const merged = {};
  template.forEach((t) => {
    const dbField = saved[t.key];
    merged[t.key] = {
      type: dbField?.type || t.type,
      label: t.label,
      value: dbField ? dbField.value : t.value
    };
  });
  return merged;
}

// Convert an uploaded file to a base64 data URL so it can be stored directly
// as the field's text value — no separate file-storage server needed.
function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Downscale + re-compress large photos (e.g. a phone photo of the campus
// building) before they're turned into a data URL. This is the fix for
// uploads that "don't work": a full-size photo can encode to a multi-MB
// base64 string that many hosts (and slow connections) silently reject or
// time out on. GIFs and SVGs are passed through untouched so animation /
// vector quality isn't lost.
async function fileToOptimizedDataUrl(file, { maxDim = 1920, quality = 0.85 } = {}) {
  if (file.type === "image/svg+xml" || file.type === "image/gif") {
    return fileToDataUrl(file);
  }
  try {
    const bitmap = await createImageBitmap(file);
    let { width, height } = bitmap;
    if (width > maxDim || height > maxDim) {
      const scale = maxDim / Math.max(width, height);
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d").drawImage(bitmap, 0, 0, width, height);

    // Try progressively lower quality until the encoded result is a
    // reasonable size, so even a very large original still ends up uploadable.
    let q = quality;
    let dataUrl = canvas.toDataURL("image/jpeg", q);
    while (dataUrl.length > 3.5 * 1024 * 1024 && q > 0.4) {
      q -= 0.15;
      dataUrl = canvas.toDataURL("image/jpeg", q);
    }
    return dataUrl;
  } catch {
    // createImageBitmap unsupported/failed — fall back to the raw file.
    return fileToDataUrl(file);
  }
}

// "This week at SRIST" notes are stored as one field (hero.weekNotes) whose
// value is a JSON array of {text, color}, so any number of notes can be
// added/removed instead of being locked to a fixed count.
function parseNotesList(raw) {
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function Customize() {
  const { user, isLoggedIn, loading, token } = useAuth();
  const { refreshTheme } = useTheme();
  const [activeSection, setActiveSection] = useState("hero");
  const [fields, setFields] = useState({});
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    setStatus(null);
    contentApi
      .getSection(activeSection)
      .then(({ fields }) => setFields(mergeWithTemplate(activeSection, fields || {})))
      .catch(() => setFields(mergeWithTemplate(activeSection, {})));
  }, [activeSection]);

  // Not logged in? Send to sign-in. Logged in but not the admin? Send home —
  // this is a UX convenience only; the real enforcement is server-side
  // (requireAdmin on the save/delete routes), so this check is safe to
  // keep simple.
  if (!loading && !isLoggedIn) return <Navigate to="/sign-in" replace />;
  if (!loading && isLoggedIn && !user?.isAdmin) return <Navigate to="/" replace />;

  function updateField(key, patch) {
    setFields((f) => ({ ...f, [key]: { ...f[key], ...patch } }));
  }

  async function handleImageUpload(key, file) {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      setStatus({ ok: false, msg: "Image too large — please use a file under 15MB." });
      return;
    }
    setStatus({ ok: true, msg: "Processing image…" });
    try {
      const dataUrl = await fileToOptimizedDataUrl(file);
      updateField(key, { value: dataUrl });
      setStatus({ ok: true, msg: "Image ready — click \"Save\" below to publish it." });
    } catch {
      setStatus({ ok: false, msg: "Couldn't read that image — try a different file." });
    }
  }

  // ---- "This week at SRIST" notes list (hero.weekNotes) ----
  function getNotesList() {
    return parseNotesList(fields.weekNotes?.value);
  }
  function setNotesList(list) {
    updateField("weekNotes", { type: "textarea", value: JSON.stringify(list), label: fields.weekNotes?.label || "This week at SRIST — notes" });
  }
  function updateNote(i, patch) {
    const list = getNotesList();
    list[i] = { ...list[i], ...patch };
    setNotesList(list);
  }
  function addNote() {
    setNotesList([...getNotesList(), { text: "New note", color: "#E8573F" }]);
  }
  function removeNote(i) {
    const list = getNotesList();
    list.splice(i, 1);
    setNotesList(list);
  }

  async function saveSection() {
    setBusy(true);
    setStatus(null);
    try {
      await contentApi.saveSection(activeSection, fields, token);
      if (activeSection === "theme") refreshTheme();
      setStatus({ ok: true, msg: "Saved. Refresh the homepage to see the change." });
    } catch (err) {
      setStatus({ ok: false, msg: err.message });
    } finally {
      setBusy(false);
    }
  }

  const entries = Object.entries(fields);

  return (
    <div className="customize-page">
      <div className="wrap">
        <div className="eyebrow">ADMIN</div>
        <h2>Customize site content</h2>
        <p className="lead" style={{ color: "var(--steel)", marginBottom: 28 }}>
          Pick a section on the left, then edit its text, logo, photos, and
          colors directly — every field here maps straight to something on
          the live site, so there's nothing extra to configure. Upload
          photos directly (large camera photos are auto-resized so they
          still upload fine), pick colors with the swatch or a hex code,
          and set a different logo for light vs dark mode under
          "Navbar & Logo". Click "Save" at the bottom of a section to
          publish your changes.
        </p>

        <div className="customize-layout">
          <aside className="customize-sidebar">
            {SECTIONS.map((s) => (
              <button
                key={s.key}
                className={`customize-section-btn ${activeSection === s.key ? "active" : ""}`}
                onClick={() => setActiveSection(s.key)}
              >
                {s.label}
              </button>
            ))}
          </aside>

          <div className="customize-panel">
            <h3 className="customize-panel-title">
              {SECTIONS.find((s) => s.key === activeSection)?.label}
            </h3>
            {entries.map(([key, field]) => {
              // ---- special case: theme mode toggle ----
              if (activeSection === "theme" && key === "mode") {
                return (
                  <div className="customize-field" key={key}>
                    <div className="customize-field-head"><label>Site mode</label></div>
                    <div className="theme-toggle-row">
                      <button
                        type="button"
                        className={`theme-toggle-btn ${field.value !== "dark" ? "active" : ""}`}
                        onClick={() => updateField(key, { value: "light" })}
                      >
                        ☀️ Light
                      </button>
                      <button
                        type="button"
                        className={`theme-toggle-btn ${field.value === "dark" ? "active" : ""}`}
                        onClick={() => updateField(key, { value: "dark" })}
                      >
                        🌙 Dark
                      </button>
                    </div>
                  </div>
                );
              }

              // ---- special case: "This week at SRIST" notes list ----
              if (activeSection === "hero" && key === "weekNotes") {
                const list = getNotesList();
                return (
                  <div className="customize-field" key={key}>
                    <div className="customize-field-head"><label>This week at SRIST — notes</label></div>
                    {list.map((note, i) => (
                      <div className="week-note-row" key={i}>
                        <input
                          type="color"
                          value={/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(note.color) ? note.color : "#E8573F"}
                          onChange={(e) => updateNote(i, { color: e.target.value })}
                        />
                        <input
                          type="text"
                          value={note.text || ""}
                          onChange={(e) => updateNote(i, { text: e.target.value })}
                        />
                        <button type="button" className="link-btn" onClick={() => removeNote(i)}>Remove</button>
                      </div>
                    ))}
                    <button type="button" className="btn btn-solid" style={{ marginTop: 10 }} onClick={addNote}>
                      + Add note
                    </button>
                  </div>
                );
              }

              return (
              <div className="customize-field" key={key}>
                <div className="customize-field-head">
                  <label>{field.label || key}</label>
                </div>

                {field.type === "textarea" && (
                  <textarea
                    rows={4}
                    value={field.value || ""}
                    onChange={(e) => updateField(key, { value: e.target.value })}
                  />
                )}

                {field.type === "text" && (
                  <input
                    type="text"
                    value={field.value || ""}
                    onChange={(e) => updateField(key, { value: e.target.value })}
                  />
                )}

                {field.type === "image" && (
                  <>
                    <div className="customize-image-upload-row">
                      <label className="btn btn-solid customize-upload-btn">
                        Upload image
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: "none" }}
                          onChange={(e) => {
                            handleImageUpload(key, e.target.files?.[0]);
                            e.target.value = ""; // allow re-selecting the same file
                          }}
                        />
                      </label>
                      <span className="customize-or">or paste a URL below</span>
                      {field.value && (
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => updateField(key, { value: "" })}
                        >
                          Clear image
                        </button>
                      )}
                    </div>
                    {/* Once an image is uploaded the value is a base64 data URL —
                        the field is made read-only so a stray keystroke can't
                        silently corrupt it. Use "Clear image" first to switch
                        back to typing a plain URL instead. */}
                    <input
                      type="text"
                      placeholder="/assets/your-image.png or https://..."
                      readOnly={field.value && field.value.startsWith("data:")}
                      value={field.value && field.value.startsWith("data:") ? "(uploaded image — click \"Clear image\" to replace with a URL)" : field.value || ""}
                      onChange={(e) => updateField(key, { value: e.target.value })}
                    />
                    {field.value && (
                      <img src={field.value} alt="" className="customize-image-preview" />
                    )}
                  </>
                )}

                {field.type === "color" && (
                  <div className="customize-color-row">
                    <input
                      type="color"
                      value={/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(field.value) ? field.value : "#E8573F"}
                      onChange={(e) => updateField(key, { value: e.target.value })}
                    />
                    <input
                      type="text"
                      value={field.value || ""}
                      onChange={(e) => updateField(key, { value: e.target.value })}
                    />
                  </div>
                )}
              </div>
              );
            })}

            <div className="customize-save-row">
              <button type="button" className="btn btn-glow" onClick={saveSection} disabled={busy}>
                {busy ? "Saving..." : `Save "${activeSection}" section`}
              </button>
              {status && (
                <p className={`form-status ${status.ok ? "ok" : "err"}`}>
                  {status.ok ? "✓ " : "✗ "}{status.msg}
                </p>
              )}
            </div>
          </div>
        </div>

        <p style={{ marginTop: 24 }}>
          <Link to="/" className="link-btn">← Back to homepage</Link>
        </p>
      </div>
    </div>
  );
}
