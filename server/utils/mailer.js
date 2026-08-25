import nodemailer from "nodemailer";

// Uses a Gmail account + a 16-character Gmail "App Password" (NOT your normal
// Gmail password — regular passwords are blocked by Google for SMTP).
// How to create one:
//   1. Turn on 2-Step Verification on the Gmail account: myaccount.google.com/security
//   2. Go to myaccount.google.com/apppasswords
//   3. Create an app password (choose "Mail" / "Other"), copy the 16-char code
//   4. Put the Gmail address in EMAIL_USER and that 16-char code in
//      EMAIL_APP_PASSWORD in server/.env (no spaces).
//
// IMPORTANT: the transporter is created lazily (inside getTransporter(), at
// send-time) rather than once at the top of this module. This file gets
// imported indirectly by server.js (server.js -> routes/auth.js ->
// utils/mailer.js), and in ES modules ALL `import` statements are hoisted
// and run before any other code — including the `dotenv.config()` call in
// server.js, even though that call is written above the auth.js import.
// So if the transporter were built at module-load time, process.env.EMAIL_USER
// / EMAIL_APP_PASSWORD would still be undefined when it read them, causing
// nodemailer to fail with "Missing credentials for 'PLAIN'" even though the
// .env file is correct. Building it inside the function guarantees
// dotenv.config() has already run by the time we read process.env.
let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD
      }
    });
  }
  return transporter;
}

// Generic 6-digit OTP email, used for the login OTP step, the
// change-password OTP step, and email verification after signup /
// admin account creation. `purpose` only changes the wording shown;
// `expiresLabel` controls the human-readable expiry text (e.g. "60 seconds").
export async function sendOtpEmail(toEmail, otp, purpose = "login", expiresLabel = "10 minutes") {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_APP_PASSWORD) {
    throw new Error("EMAIL_USER / EMAIL_APP_PASSWORD are not set in server/.env");
  }

  const headings = {
    login: "Your SRIST login code",
    "password-change": "Confirm your password change",
    signup: "Verify your SRIST account"
  };
  const intros = {
    login: "Use this code to finish logging in to SRIST:",
    "password-change": "Use this code to confirm you want to change your account password:",
    signup: "Use this code to verify your email address and activate your account:"
  };
  const heading = headings[purpose] || headings.login;
  const intro = intros[purpose] || intros.login;

  await getTransporter().sendMail({
    from: `"SRIST" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: heading,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; color: #1a1a1a;">
        <h2 style="margin-bottom: 4px;">${heading}</h2>
        <p>${intro}</p>
        <p style="margin: 24px 0; text-align:center;">
          <span style="display:inline-block; background:#f1f5f9; color:#0f172a; font-size:32px; font-weight:bold; letter-spacing:8px; padding:14px 22px; border-radius:8px;">
            ${otp}
          </span>
        </p>
        <p style="font-size: 13px; color: #888;">This code expires in ${expiresLabel}. If you didn't request this, you can ignore this email.</p>
      </div>
    `
  });
}
