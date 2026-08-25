import express from "express";
import Faculty from "../models/Faculty.js";
import DEPARTMENTS from "../utils/departments.js";

const router = express.Router();

// ---------- GET EVERY FACULTY MEMBER, EVERY DEPARTMENT  (PUBLIC) ----------
// Feeds the site-wide Faculty directory page (/faculty) — one photo card per
// person, across every department, not scoped to a single course page like
// /api/department/:dept does.
router.get("/", async (req, res) => {
  try {
    const dept = (req.query.dept || "").toLowerCase();
    const filter = dept && DEPARTMENTS.includes(dept) ? { dept } : {};

    const faculty = await Faculty.find(filter).sort({ dept: 1, order: 1, createdAt: 1 });
    res.json({ faculty });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
