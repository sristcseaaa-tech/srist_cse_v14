// MUST be the very first import. ES module `import` statements all execute
// top-to-bottom, in file order, before any other code runs — including a
// later `dotenv.config()` call. Since routes/auth.js -> utils/mailer.js reads
// process.env.EMAIL_USER / EMAIL_APP_PASSWORD at import time, dotenv has to
// finish loading before that import line below runs, or those vars are still
// undefined (this was the cause of "Missing credentials for 'PLAIN'").
import "dotenv/config";

import express from "express";
import cors from "cors";

import { connectDatabases } from "./db.js";
import statsRoutes from "./routes/stats.js";
import coursesRoutes from "./routes/courses.js";
import recruitersRoutes from "./routes/recruiters.js";
import contactRoutes from "./routes/contact.js";
import authRoutes from "./routes/auth.js";
import contentRoutes from "./routes/content.js";
import departmentRoutes from "./routes/department.js";
import examCellRoutes from "./routes/examCell.js";
import facultyRoutes from "./routes/faculty.js";
import taskRoutes from "./routes/tasks.js";

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "*" }));
app.use(express.json({ limit: "50mb" }));

app.use("/api/stats", statsRoutes);
app.use("/api/courses", coursesRoutes);
app.use("/api/recruiters", recruitersRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/content", contentRoutes);
app.use("/api/department", departmentRoutes);
app.use("/api/exam-cell", examCellRoutes);
app.use("/api/faculty", facultyRoutes);
app.use("/api/tasks", taskRoutes);

app.get("/api/health", (req, res) => res.json({ ok: true, service: "srist-api" }));

// Safety net: catches anything that slips past a route's own try/catch
// (e.g. a synchronous throw) so it's always logged and always JSON, not a
// bare HTML error page.
app.use((err, req, res, next) => {
  console.error("Unhandled error on", req.method, req.originalUrl, ":", err);
  res.status(500).json({ error: err.message || "Internal server error" });
});

const PORT = process.env.PORT || 5000;

connectDatabases()
  .then(() => {
    app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error("Database connection failed:", err.message);
    process.exit(1);
  });
