import express from "express";
import ExamNotice from "../models/ExamNotice.js";
import requireAuth from "../middleware/requireAuth.js";
import requireExamEditor from "../middleware/requireExamEditor.js";
import EXAM_YEARS from "../utils/examYears.js";

const router = express.Router();

function validYear(year) {
  return EXAM_YEARS.includes(String(year));
}

// ---------- GET ALL EXAM NOTICES, EVERY YEAR  (PUBLIC — feeds the Home page summary) ----------
router.get("/", async (req, res) => {
  try {
    const notices = await ExamNotice.find().sort({ createdAt: -1 });
    res.json({ notices });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- GET ONE YEAR'S EXAM NOTICES  (PUBLIC — feeds /exam-cells/:year) ----------
router.get("/:year", async (req, res) => {
  try {
    const year = String(req.params.year);
    if (!validYear(year)) return res.status(404).json({ error: "Unknown exam cell year" });

    const notices = await ExamNotice.find({ year }).sort({ createdAt: -1 });
    res.json({ year, notices });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- ADD AN EXAM NOTICE  (admin or exam_role only) ----------
router.post("/:year", requireAuth, requireExamEditor, async (req, res) => {
  try {
    const year = String(req.params.year);
    if (!validYear(year)) return res.status(404).json({ error: "Unknown exam cell year" });

    const { title, examDate, time, roomNo, floor, rules } = req.body;
    if (!title) return res.status(400).json({ error: "title is required" });

    const notice = await ExamNotice.create({
      year,
      title,
      examDate: examDate || "",
      time: time || "",
      roomNo: roomNo || "",
      floor: floor || "",
      rules: rules || ""
    });
    res.status(201).json({ notice });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- REMOVE AN EXAM NOTICE  (admin or exam_role only) ----------
router.delete("/:year/:id", requireAuth, requireExamEditor, async (req, res) => {
  try {
    const year = String(req.params.year);
    const deleted = await ExamNotice.findOneAndDelete({ _id: req.params.id, year });
    if (!deleted) return res.status(404).json({ error: "Exam notice not found for this year" });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
