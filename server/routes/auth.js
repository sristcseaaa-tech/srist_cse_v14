import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import User from "../models/User.js";
import requireAuth from "../middleware/requireAuth.js";
import requireAdmin from "../middleware/requireAdmin.js";
import { sendOtpEmail } from "../utils/mailer.js";
import DEPARTMENTS from "../utils/departments.js";

// Email verification (signup / admin-created accounts) — the person has
// 10 minutes to enter the code before it needs to be re-sent.
const SIGNUP_OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const SIGNUP_OTP_TTL_LABEL = "10 minutes";

// Login-with-OTP — deliberately short: 60 seconds. Once it times out the
// code is dead and won't be accepted; the person must request a new one.
const LOGIN_OTP_TTL_MS = 60 * 1000; // 60 seconds
const LOGIN_OTP_TTL_LABEL = "60 seconds";

// Change-password OTP — unrelated to login, kept at the original 10 minutes.
const PASSWORD_OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const PASSWORD_OTP_TTL_LABEL = "10 minutes";

// 6-digit numeric code, e.g. "042917". crypto.randomInt is cryptographically
// strong (unlike Math.random), which matters since this gates login/password.
function makeOtp() {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
}

const router = express.Router();

function signToken(user) {
  return jwt.sign({ sub: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

// ---------- SIGN UP  (PUSH: insert a new document) ----------
// Public self-service sign-up only exists to bootstrap the very first
// (admin) account on a brand-new install. Once at least one account exists,
// this endpoint is closed to the public — every further employee profile is
// created by an admin instead, over at POST /admin/users below.
router.post("/signup", async (req, res) => {
  try {
    const isFirstAccount = (await User.estimatedDocumentCount()) === 0;
    if (!isFirstAccount) {
      return res.status(403).json({
        error: "Public sign-up is disabled. Ask an administrator to create your account."
      });
    }

    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "name, email and password are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    // FETCH: check whether this email is already registered
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const otp = makeOtp();

    // PUSH: insert the new (first-ever, admin) user document into MongoDB
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: "admin",
      emailVerified: false,
      emailVerifyOtpCode: otp,
      emailVerifyOtpExpires: new Date(Date.now() + SIGNUP_OTP_TTL_MS)
    });

    try {
      await sendOtpEmail(user.email, otp, "signup", SIGNUP_OTP_TTL_LABEL);
    } catch (mailErr) {
      // Don't fail the whole signup just because the email didn't send —
      // the account still exists and the user can hit "resend code".
      console.error("Failed to send verification OTP email:", mailErr.message);
    }

    // No token / no auto-login here — the account exists but is unverified,
    // so login will be rejected until the emailed 6-digit code is entered
    // at POST /verify-email/otp.
    res.status(201).json({
      message: "Admin account created. Enter the 6-digit code we emailed you to verify your account.",
      email: user.email,
      otpRequired: true
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- LOG IN WITH PASSWORD  (FETCH: find by email, verify password, issue token) ----------
// Password login is now a complete, standalone method — a correct password
// logs the user straight in. It no longer forces a second OTP step; OTP is
// offered as an *alternative* login method instead (see /login/otp/* below).
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "email and password are required" });
    }

    // FETCH: find the user document by email
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    if (!user.emailVerified) {
      return res.status(403).json({
        error: "Please verify your email before logging in.",
        code: "EMAIL_NOT_VERIFIED"
      });
    }

    // PUSH: record the login time, then issue the session token directly.
    user.lastLogin = new Date();
    await user.save();

    const token = signToken(user);
    res.json({ token, user: user.toSafeObject() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- LOG IN WITH OTP, STEP 1  (FETCH: find by email, PUSH: generate + email OTP) ----------
// Alternative to password login — no password involved at all. The user
// enters just their email, gets a 6-digit code, and confirms it at
// POST /login/verify-otp (shared with the code below) to get a token.
router.post("/login/otp/request", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: "email is required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: "No account found with that email" });
    }

    if (!user.emailVerified) {
      return res.status(403).json({
        error: "Please verify your email before logging in.",
        code: "EMAIL_NOT_VERIFIED"
      });
    }

    // PUSH: generate + store the login OTP, then email it. Deliberately
    // short-lived (60 seconds) — see LOGIN_OTP_TTL_MS above.
    const otp = makeOtp();
    user.loginOtpCode = otp;
    user.loginOtpExpires = new Date(Date.now() + LOGIN_OTP_TTL_MS);
    await user.save();

    try {
      await sendOtpEmail(user.email, otp, "login", LOGIN_OTP_TTL_LABEL);
    } catch (mailErr) {
      console.error("Failed to send login OTP email:", mailErr.message);
      return res.status(500).json({ error: "Could not send the login code email. Please try again." });
    }

    res.json({
      otpRequired: true,
      email: user.email,
      expiresInSeconds: LOGIN_OTP_TTL_MS / 1000,
      message: "We emailed you a 6-digit code. Enter it within 60 seconds to log in."
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- VERIFY LOGIN OTP  (FETCH: find by email, check code, then issue token) ----------
router.post("/login/verify-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ error: "email and otp are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !user.loginOtpCode) {
      return res.status(400).json({ error: "No login code is pending for this account. Please log in again." });
    }

    if (user.loginOtpExpires && user.loginOtpExpires < new Date()) {
      user.loginOtpCode = null;
      user.loginOtpExpires = null;
      await user.save();
      return res.status(400).json({
        error: "This code expired after 60 seconds. Click \"Resend code\" to get a new one.",
        code: "OTP_EXPIRED"
      });
    }

    if (otp !== user.loginOtpCode) {
      return res.status(401).json({ error: "Incorrect code. Please try again." });
    }

    // PUSH: clear the used OTP and record the login time
    user.loginOtpCode = null;
    user.loginOtpExpires = null;
    user.lastLogin = new Date();
    await user.save();

    const token = signToken(user);
    res.json({ token, user: user.toSafeObject() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- RESEND LOGIN OTP ----------
router.post("/login/resend-otp", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    // Same response whether or not the account exists / has a pending OTP,
    // so this endpoint can't be used to check which emails are registered.
    const genericMessage = "If a login code was pending for that account, a new one has been sent.";
    if (!user || !user.loginOtpCode) {
      return res.json({ ok: true, message: genericMessage });
    }

    const otp = makeOtp();
    user.loginOtpCode = otp;
    user.loginOtpExpires = new Date(Date.now() + LOGIN_OTP_TTL_MS);
    await user.save();

    await sendOtpEmail(user.email, otp, "login", LOGIN_OTP_TTL_LABEL);

    res.json({ ok: true, message: genericMessage, expiresInSeconds: LOGIN_OTP_TTL_MS / 1000 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- VERIFY EMAIL WITH OTP  (FETCH: find by email, check code, PUSH: mark verified) ----------
// Replaces the old click-through email link — the person enters the
// 6-digit code that was emailed to them at signup / account creation.
router.post("/verify-email/otp", async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ error: "email and otp are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({ error: "No account found with that email" });
    }
    if (user.emailVerified) {
      return res.json({ ok: true, message: "This account is already verified. You can log in." });
    }
    if (!user.emailVerifyOtpCode) {
      return res.status(400).json({ error: "No verification code is pending. Please request a new one." });
    }

    if (user.emailVerifyOtpExpires && user.emailVerifyOtpExpires < new Date()) {
      user.emailVerifyOtpCode = null;
      user.emailVerifyOtpExpires = null;
      await user.save();
      return res.status(400).json({
        error: "This code has expired. Please request a new one.",
        code: "OTP_EXPIRED"
      });
    }

    if (otp !== user.emailVerifyOtpCode) {
      return res.status(401).json({ error: "Incorrect code. Please try again." });
    }

    user.emailVerified = true;
    user.emailVerifyOtpCode = null;
    user.emailVerifyOtpExpires = null;
    await user.save();

    res.json({ ok: true, message: "Email verified successfully. You can now log in." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- RESEND EMAIL-VERIFICATION OTP  (PUSH: new code + re-send email) ----------
router.post("/verify-email/resend-otp", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    // Same response whether or not the account exists/is already verified,
    // so this endpoint can't be used to check which emails are registered.
    const genericMessage = "If that account exists and isn't verified yet, a new code has been sent.";
    if (!user || user.emailVerified) {
      return res.json({ ok: true, message: genericMessage });
    }

    const otp = makeOtp();
    user.emailVerifyOtpCode = otp;
    user.emailVerifyOtpExpires = new Date(Date.now() + SIGNUP_OTP_TTL_MS);
    await user.save();

    await sendOtpEmail(user.email, otp, "signup", SIGNUP_OTP_TTL_LABEL);

    res.json({ ok: true, message: genericMessage });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- CURRENT USER  (FETCH: find by id from the JWT) ----------
router.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json({ user: user.toSafeObject() });
});

// ---------- LOG OUT  (PUSH: record the logout time) ----------
// JWTs are stateless, so "logout" here just records the event server-side;
// the client is responsible for discarding its token.
router.post("/logout", requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ error: "User not found" });

  user.lastLogout = new Date();
  await user.save();

  res.json({ ok: true });
});

// ---------- UPDATE PROFILE  (name / email) ----------
router.put("/profile", requireAuth, async (req, res) => {
  try {
    const { name, email } = req.body;
    if (!name || !email) {
      return res.status(400).json({ error: "name and email are required" });
    }

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    const normalizedEmail = email.toLowerCase().trim();
    if (normalizedEmail !== user.email) {
      // FETCH: make sure no other account already uses this email
      const existing = await User.findOne({ email: normalizedEmail });
      if (existing && String(existing._id) !== String(user._id)) {
        return res.status(409).json({ error: "Another account already uses this email" });
      }
    }

    user.name = name.trim();
    user.email = normalizedEmail;
    await user.save();

    res.json({ user: user.toSafeObject() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- UPDATE PROFILE PHOTO  (PUSH: store a base64 data URL on the user) ----------
router.put("/profile/photo", requireAuth, async (req, res) => {
  try {
    const { imageDataUrl } = req.body;
    if (!imageDataUrl) {
      return res.status(400).json({ error: "imageDataUrl is required" });
    }
    if (!/^data:image\/(png|jpe?g|gif|webp);base64,/.test(imageDataUrl)) {
      return res.status(400).json({ error: "Image must be a PNG, JPEG, GIF, or WEBP file" });
    }
    // Rough size guard on the base64 payload (~2MB of actual image data).
    if (imageDataUrl.length > 2_800_000) {
      return res.status(400).json({ error: "Image is too large. Please use a photo under 2MB." });
    }

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    user.profileImage = imageDataUrl;
    await user.save();

    res.json({ user: user.toSafeObject() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- REMOVE PROFILE PHOTO ----------
router.delete("/profile/photo", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    user.profileImage = null;
    await user.save();

    res.json({ user: user.toSafeObject() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- SET BIRTHDAY  (PUSH: one-time security field on the user) ----------
// Body: { birthday: "YYYY-MM-DD" }. This isn't a plain profile field — once
// set it becomes a second authentication factor required to change the
// password (see /password/request-otp below), so it can only be set once
// here. The client prompts for it right after login if it's still missing
// (BirthdayPrompt.jsx) — guests/logged-out visitors never see that prompt.
router.put("/profile/birthday", requireAuth, async (req, res) => {
  try {
    const { birthday } = req.body;
    if (!birthday || !/^\d{4}-\d{2}-\d{2}$/.test(birthday)) {
      return res.status(400).json({ error: "birthday is required, as YYYY-MM-DD" });
    }

    const parsed = new Date(birthday);
    if (Number.isNaN(parsed.getTime()) || parsed > new Date()) {
      return res.status(400).json({ error: "That doesn't look like a valid birthday" });
    }

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    if (user.birthday) {
      return res.status(409).json({
        error: "Your birthday is already on file. Contact an admin if it needs to change."
      });
    }

    user.birthday = birthday;
    await user.save();

    res.json({ user: user.toSafeObject() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- CHANGE PASSWORD, STEP 1: verify birthday + current password, send OTP ----------
// Doesn't touch passwordHash yet — the new password is only supplied (and
// applied) at the confirm step below, once the emailed code is entered.
// Birthday is checked first as a second factor on top of the password —
// an account with no birthday on file yet can't change its password until
// one is set (via PUT /profile/birthday, prompted for right after login).
router.post("/password/request-otp", requireAuth, async (req, res) => {
  try {
    const { currentPassword, birthday } = req.body;
    if (!currentPassword) {
      return res.status(400).json({ error: "currentPassword is required" });
    }
    if (!birthday) {
      return res.status(400).json({ error: "birthday is required" });
    }

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    if (!user.birthday) {
      return res.status(400).json({
        error: "Please add your birthday to your profile first — it's needed to verify password changes."
      });
    }
    if (birthday !== user.birthday) {
      return res.status(401).json({ error: "Birthday does not match our records" });
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Current password is incorrect" });
    }

    const otp = makeOtp();
    user.passwordOtpCode = otp;
    user.passwordOtpExpires = new Date(Date.now() + PASSWORD_OTP_TTL_MS);
    await user.save();

    try {
      await sendOtpEmail(user.email, otp, "password-change", PASSWORD_OTP_TTL_LABEL);
    } catch (mailErr) {
      console.error("Failed to send password-change OTP email:", mailErr.message);
      return res.status(500).json({ error: "Could not send the confirmation code email. Please try again." });
    }

    res.json({ ok: true, message: "We emailed you a 6-digit code. Enter it to confirm the password change." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- CHANGE PASSWORD, STEP 2: confirm OTP, then apply the new password ----------
router.put("/password/verify-otp", requireAuth, async (req, res) => {
  try {
    const { otp, newPassword } = req.body;
    if (!otp || !newPassword) {
      return res.status(400).json({ error: "otp and newPassword are required" });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters" });
    }

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    if (!user.passwordOtpCode) {
      return res.status(400).json({ error: "No password-change code is pending. Please start again." });
    }

    if (user.passwordOtpExpires && user.passwordOtpExpires < new Date()) {
      user.passwordOtpCode = null;
      user.passwordOtpExpires = null;
      await user.save();
      return res.status(400).json({ error: "This code has expired. Please start again." });
    }

    if (otp !== user.passwordOtpCode) {
      return res.status(401).json({ error: "Incorrect code. Please try again." });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.passwordOtpCode = null;
    user.passwordOtpExpires = null;
    await user.save();

    res.json({ ok: true, message: "Password changed." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ==================== ADMIN: EMPLOYEE / USER MANAGEMENT ====================
// Everything below is admin-only (requireAdmin). Lets an admin see every
// account, delete one, or set someone's role — "user" (no special access),
// "editor" (can manage exactly one department's page — pass editorDept), or
// "admin" (full access, same as this account).

// ---------- CREATE A NEW EMPLOYEE PROFILE  (PUSH: insert a new document, admin only) ----------
// This is how every account gets created day-to-day now that public
// /signup is closed. The admin sets the department and role up front —
// Body: { name, email, password, role?: "user"|"editor"|"admin", department?, editorDept? }
// department is the employee's own department (any role); editorDept is
// which department page they're allowed to edit and is required (and must
// match one of DEPARTMENTS) when role is "editor".
router.post("/admin/users", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, email, password, role = "user", department, editorDept } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: "name, email and password are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }
    if (!["user", "editor", "admin", "exam_role"].includes(role)) {
      return res.status(400).json({ error: "role must be one of: user, editor, admin, exam_role" });
    }
    if (department && !DEPARTMENTS.includes(department)) {
      return res.status(400).json({ error: `department must be one of: ${DEPARTMENTS.join(", ")}` });
    }
    if (role === "editor") {
      const dept = editorDept || department;
      if (!dept || !DEPARTMENTS.includes(dept)) {
        return res.status(400).json({ error: `editorDept must be one of: ${DEPARTMENTS.join(", ")}` });
      }
    }

    // FETCH: check whether this email is already registered
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const otp = makeOtp();

    // PUSH: insert the new employee document, unverified. The email address
    // is confirmed with a 6-digit code (same flow as signup) rather than a
    // click-through link, and rather than being auto-verified — the
    // employee has to actually open their inbox and prove the address is
    // theirs before they can log in for the first time.
    const user = await User.create({
      name,
      email,
      passwordHash,
      role,
      department: department || (role === "editor" ? editorDept : null) || null,
      editorDept: role === "editor" ? editorDept || department : null,
      emailVerified: false,
      emailVerifyOtpCode: otp,
      emailVerifyOtpExpires: new Date(Date.now() + SIGNUP_OTP_TTL_MS)
    });

    try {
      await sendOtpEmail(user.email, otp, "signup", SIGNUP_OTP_TTL_LABEL);
    } catch (mailErr) {
      // Don't fail account creation just because the email didn't send —
      // the account still exists and can request a new code from /sign-in.
      console.error("Failed to send verification OTP email:", mailErr.message);
    }

    res.status(201).json({ user: user.toSafeObject() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- LIST ALL USERS ----------
router.get("/admin/users", requireAuth, requireAdmin, async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ users: users.map((u) => u.toSafeObject()) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- DELETE A USER'S PROFILE ----------
router.delete("/admin/users/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    if (String(req.params.id) === String(req.currentUser._id)) {
      return res.status(400).json({ error: "You can't delete your own account from here" });
    }

    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "User not found" });

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---------- SET A USER'S ROLE / DEPARTMENT PRIVILEGE ----------
// Body: { role: "user" | "editor" | "admin" | "exam_role", editorDept?: "cse"|"me"|"etce"|"ee"|"ce" }
// editorDept is required (and validated) when role is "editor"; it's cleared
// for every other role. "exam_role" needs no editorDept — it grants access
// to the Exam Cell pages (all years) instead of a single department.
router.put("/admin/users/:id/role", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { role, editorDept, department } = req.body;
    if (!["user", "editor", "admin", "exam_role"].includes(role)) {
      return res.status(400).json({ error: "role must be one of: user, editor, admin, exam_role" });
    }
    if (role === "editor") {
      if (!editorDept || !DEPARTMENTS.includes(editorDept)) {
        return res.status(400).json({ error: `editorDept must be one of: ${DEPARTMENTS.join(", ")}` });
      }
    }
    if (department !== undefined && department !== null && !DEPARTMENTS.includes(department)) {
      return res.status(400).json({ error: `department must be one of: ${DEPARTMENTS.join(", ")}` });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    user.role = role;
    user.editorDept = role === "editor" ? editorDept : null;
    if (department !== undefined) {
      user.department = department || (role === "editor" ? editorDept : null);
    }
    await user.save();

    res.json({ user: user.toSafeObject() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
