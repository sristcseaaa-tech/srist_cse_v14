import express from "express";
import Faculty from "../models/Faculty.js";
import Notice from "../models/Notice.js";
import Event from "../models/Event.js";
import requireAuth from "../middleware/requireAuth.js";
import requireDeptEditor from "../middleware/requireDeptEditor.js";
import DEPARTMENTS from "../utils/departments.js";

const router = express.Router();

function validDept(dept) {
  return DEPARTMENTS.includes((dept || "").toLowerCase());
}

// Student-year targeting used by notices/events: "all" or "1"/"2"/"3".
const NOTICE_YEARS = ["all", "1", "2", "3"];
function normalizeYear(year) {
  const y = String(year ?? "all");
  return NOTICE_YEARS.includes(y) ? y : "all";
}

// ---------- GET EVERYTHING FOR ONE DEPARTMENT  (PUBLIC — feeds the course page) ----------
router.get("/:dept", async (req, res) => {
  try {
    const dept = req.params.dept.toLowerCase();
    if (!validDept(dept)) return res.status(404).json({ error: "Unknown department" });

    const [faculty, notices, events] = await Promise.all([
      Faculty.find({ dept }).sort({ order: 1, createdAt: 1 }),
      Notice.find({ dept }).sort({ createdAt: -1 }),
      Event.find({ dept }).sort({ createdAt: -1 })
    ]);

    res.json({ dept, faculty, notices, events });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ==================== FACULTY ====================

router.post("/:dept/faculty", requireAuth, requireDeptEditor, async (req, res) => {
  try {
    const dept = req.params.dept.toLowerCase();
    if (!validDept(dept)) return res.status(404).json({ error: "Unknown department" });

    const { name, role, subject, photo, order } = req.body;
    if (!name) return res.status(400).json({ error: "name is required" });

    const faculty = await Faculty.create({
      dept,
      name,
      role: role || "",
      subject: subject || "",
      photo: photo || null,
      order: Number.isFinite(order) ? order : 0
    });
    res.status(201).json({ faculty });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

router.put("/:dept/faculty/:id", requireAuth, requireDeptEditor, async (req, res) => {
  try {
    const dept = req.params.dept.toLowerCase();
    const { name, role, subject, photo, order } = req.body;

    const faculty = await Faculty.findOne({ _id: req.params.id, dept });
    if (!faculty) return res.status(404).json({ error: "Faculty member not found in this department" });

    if (name !== undefined) faculty.name = name;
    if (role !== undefined) faculty.role = role;
    if (subject !== undefined) faculty.subject = subject;
    if (photo !== undefined) faculty.photo = photo;
    if (Number.isFinite(order)) faculty.order = order;
    await faculty.save();

    res.json({ faculty });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

router.delete("/:dept/faculty/:id", requireAuth, requireDeptEditor, async (req, res) => {
  try {
    const dept = req.params.dept.toLowerCase();
    const deleted = await Faculty.findOneAndDelete({ _id: req.params.id, dept });
    if (!deleted) return res.status(404).json({ error: "Faculty member not found in this department" });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ==================== NOTICES ====================

router.post("/:dept/notices", requireAuth, requireDeptEditor, async (req, res) => {
  try {
    const dept = req.params.dept.toLowerCase();
    if (!validDept(dept)) return res.status(404).json({ error: "Unknown department" });

    const { title, body, year, image } = req.body;
    if (!title) return res.status(400).json({ error: "title is required" });

    const notice = await Notice.create({
      dept,
      title,
      body: body || "",
      year: normalizeYear(year),
      image: image || null
    });
    res.status(201).json({ notice });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

router.delete("/:dept/notices/:id", requireAuth, requireDeptEditor, async (req, res) => {
  try {
    const dept = req.params.dept.toLowerCase();
    const deleted = await Notice.findOneAndDelete({ _id: req.params.id, dept });
    if (!deleted) return res.status(404).json({ error: "Notice not found in this department" });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ==================== EVENTS ====================

router.post("/:dept/events", requireAuth, requireDeptEditor, async (req, res) => {
  try {
    const dept = req.params.dept.toLowerCase();
    if (!validDept(dept)) return res.status(404).json({ error: "Unknown department" });

    const { title, description, image, year } = req.body;
    if (!title) return res.status(400).json({ error: "title is required" });

    const event = await Event.create({
      dept,
      title,
      description: description || "",
      image: image || null,
      year: normalizeYear(year)
    });
    res.status(201).json({ event });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

router.delete("/:dept/events/:id", requireAuth, requireDeptEditor, async (req, res) => {
  try {
    const dept = req.params.dept.toLowerCase();
    const deleted = await Event.findOneAndDelete({ _id: req.params.id, dept });
    if (!deleted) return res.status(404).json({ error: "Event not found in this department" });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
