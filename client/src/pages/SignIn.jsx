import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import PasswordField from "../components/PasswordField.jsx";

const LOGIN_OTP_SECONDS = 60;

// Only login lives here now (at /sign-in and /log-in). Self-service sign-up
// has been removed — accounts are created by an admin from the Admin page
// (see AdminUsers.jsx), so there's no "Sign Up" tab or link to reach here.
export default function SignIn() {
  const { login, requestLoginOtp, verifyLoginOtp, resendLoginOtp, resendVerification, verifyEmailOtp } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [infoMessage, setInfoMessage] = useState(null); // e.g. "check your email"

  // ---- Email-not-verified step: shown inline under the login form when a
  // login attempt fails because the account's email isn't verified yet. A
  // fresh 6-digit code is sent automatically the moment this appears; the
  // person enters it here (no more "click the link in your email").
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendStatus, setResendStatus] = useState(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [verifyError, setVerifyError] = useState(null);
  const [verifyBusy, setVerifyBusy] = useState(false);

  // ---- Login method: the user picks ONE way to log in — a password, or a
  // one-time code emailed to them. Only one of these is required, not both.
  const [loginMethod, setLoginMethod] = useState("password"); // "password" | "otp"

  // ---- OTP login step: shown once a code has been requested (either after
  // a correct password used to — no longer — or, now, straight from the
  // "Log in with OTP" method with just an email). `otpStage` is false until
  // a code has actually been sent. The code is only valid for 60 seconds —
  // `otpSecondsLeft` drives a live countdown and locks the form once it
  // hits 0, so an expired code can never be submitted; only "Resend code"
  // gets you a working one again.
  const [otpStage, setOtpStage] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpError, setOtpError] = useState(null);
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpResendStatus, setOtpResendStatus] = useState(null);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(LOGIN_OTP_SECONDS);
  const otpTickRef = useRef(null);

  function startOtpCountdown() {
    setOtpSecondsLeft(LOGIN_OTP_SECONDS);
  }

  // Tick the countdown down to 0 once a second while the OTP step is open.
  useEffect(() => {
    if (!otpStage) return undefined;
    otpTickRef.current = setInterval(() => {
      setOtpSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(otpTickRef.current);
  }, [otpStage]);

  const otpExpired = otpStage && otpSecondsLeft <= 0;

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  function switchLoginMethod(next) {
    setLoginMethod(next);
    setError(null);
    setInfoMessage(null);
    setNeedsVerification(false);
    setOtpStage(false);
    setOtpCode("");
    setOtpError(null);
    setOtpResendStatus(null);
  }

  async function sendVerificationCode() {
    setResendStatus("sending");
    setVerifyError(null);
    try {
      const { message } = await resendVerification(form.email);
      setResendStatus(message || "Verification code sent.");
    } catch (err) {
      setResendStatus(err.message || "Could not send the verification code.");
    }
  }

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setNeedsVerification(false);
    setResendStatus(null);
    setBusy(true);
    try {
      if (loginMethod === "password") {
        // FETCH: finds user, verifies password, and (on success) logs in
        // directly — a correct password is enough on its own.
        await login({ email: form.email, password: form.password });
        navigate("/");
      } else {
        // OTP method: no password involved. Just request a 6-digit code
        // for this email and move to the code-entry step.
        await requestLoginOtp(form.email);
        setOtpStage(true);
        startOtpCountdown();
        setInfoMessage("We emailed you a 6-digit code. Enter it within 60 seconds to log in.");
      }
    } catch (err) {
      setError(err.message);
      if (err.code === "EMAIL_NOT_VERIFIED") {
        setNeedsVerification(true);
        // Fire off a fresh verification code right away so the person
        // doesn't have to ask for one separately.
        sendVerificationCode();
      }
    } finally {
      setBusy(false);
    }
  }

  async function submitVerify(e) {
    e.preventDefault();
    setVerifyError(null);
    setVerifyBusy(true);
    try {
      const { message } = await verifyEmailOtp({ email: form.email, otp: verifyCode });
      setNeedsVerification(false);
      setVerifyCode("");
      setResendStatus(null);
      setInfoMessage(message || "Email verified. You can log in now.");
    } catch (err) {
      setVerifyError(err.message);
    } finally {
      setVerifyBusy(false);
    }
  }

  async function submitOtp(e) {
    e.preventDefault();
    if (otpExpired) {
      setOtpError('This code expired after 60 seconds. Tap "Resend code" to get a new one.');
      return;
    }
    setOtpError(null);
    setOtpBusy(true);
    try {
      await verifyLoginOtp({ email: form.email, otp: otpCode });
      navigate("/");
    } catch (err) {
      setOtpError(err.message);
      if (err.code === "OTP_EXPIRED") {
        setOtpSecondsLeft(0);
      }
    } finally {
      setOtpBusy(false);
    }
  }

  async function handleResendOtp() {
    setOtpResendStatus("sending");
    setOtpError(null);
    setOtpCode("");
    try {
      const { message } = await resendLoginOtp(form.email);
      setOtpResendStatus(message || "Code re-sent.");
      startOtpCountdown();
    } catch (err) {
      setOtpResendStatus(err.message || "Could not resend the code.");
    }
  }

  function backToLoginStep() {
    setOtpStage(false);
    setOtpCode("");
    setOtpError(null);
    setOtpResendStatus(null);
    setInfoMessage(null);
  }

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card">
          {otpStage ? (
            <>
              <div className="eyebrow" style={{ justifyContent: "center" }}>VERIFY IT'S YOU</div>
              <h2 className="auth-title">Enter your login code</h2>
              <p className="auth-sub">
                We sent a 6-digit code to <strong>{form.email}</strong>.{" "}
                {otpExpired ? (
                  <span style={{ color: "#dc2626", fontWeight: 600 }}>It has expired.</span>
                ) : (
                  <>It expires in <strong>{otpSecondsLeft}s</strong>.</>
                )}
              </p>

              {infoMessage && <p className="form-status ok">✓ {infoMessage}</p>}

              <form onSubmit={submitOtp}>
                <div className="field">
                  <label>6-digit code</label>
                  <input
                    required
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    autoFocus
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="123456"
                    disabled={otpExpired}
                    style={{ letterSpacing: "6px", fontSize: "18px", textAlign: "center" }}
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-glow"
                  style={{ width: "100%", justifyContent: "center" }}
                  disabled={otpBusy || otpExpired || otpCode.length !== 6}
                >
                  {otpBusy ? "Verifying..." : otpExpired ? "Code expired" : "Verify & log in"}
                </button>
                {otpError && <p className="form-status err">✗ {otpError}</p>}

                <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between" }}>
                  <button type="button" className="link-btn" onClick={backToLoginStep}>
                    ← Back
                  </button>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={handleResendOtp}
                    disabled={otpResendStatus === "sending"}
                  >
                    {otpResendStatus === "sending" ? "Sending..." : "Resend code"}
                  </button>
                </div>
                {otpResendStatus && otpResendStatus !== "sending" && (
                  <p className="form-status ok">✓ {otpResendStatus}</p>
                )}
              </form>
            </>
          ) : (
            <>
              <div className="eyebrow" style={{ justifyContent: "center" }}>WELCOME BACK</div>
              <h2 className="auth-title">Log in to SRIST</h2>
              <p className="auth-sub">Choose how you'd like to log in.</p>

              <div className="auth-tabs method-tabs">
                <button
                  type="button"
                  className={`auth-tab ${loginMethod === "password" ? "active" : ""}`}
                  onClick={() => switchLoginMethod("password")}
                >
                  Password
                </button>
                <button
                  type="button"
                  className={`auth-tab ${loginMethod === "otp" ? "active" : ""}`}
                  onClick={() => switchLoginMethod("otp")}
                >
                  Email OTP
                </button>
              </div>

              {infoMessage && <p className="form-status ok">✓ {infoMessage}</p>}

              <form onSubmit={submit}>
                <div className="field">
                  <label>Email</label>
                  <input required type="email" value={form.email} onChange={update("email")} placeholder="you@example.com" />
                </div>
                {loginMethod === "password" && (
                  <div className="field">
                    <label>Password</label>
                    <PasswordField
                      required
                      value={form.password}
                      onChange={update("password")}
                      placeholder="••••••••"
                    />
                  </div>
                )}
                {loginMethod === "otp" && (
                  <p className="auth-sub" style={{ marginTop: -6 }}>
                    We'll email a 6-digit code to this address — no password needed.
                  </p>
                )}
                <button type="submit" className="btn btn-glow" style={{ width: "100%", justifyContent: "center" }} disabled={busy}>
                  {busy ? "Please wait..." : loginMethod === "otp" ? "Send login code" : "Log in"}
                </button>
                {error && <p className="form-status err">✗ {error}</p>}

                {needsVerification && (
                  <div style={{ marginTop: 12 }}>
                    <p className="form-status err" style={{ marginBottom: 6 }}>
                      Your email isn't verified yet.{" "}
                      {resendStatus === "sending" ? "Sending a code..." : "We just emailed you a 6-digit code."}
                    </p>
                    <div className="field">
                      <label>Verification code</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        value={verifyCode}
                        onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="123456"
                        style={{ letterSpacing: "6px", fontSize: "18px", textAlign: "center" }}
                      />
                    </div>
                    <button
                      type="button"
                      className="btn btn-solid"
                      style={{ width: "100%", justifyContent: "center" }}
                      onClick={submitVerify}
                      disabled={verifyBusy || verifyCode.length !== 6}
                    >
                      {verifyBusy ? "Verifying..." : "Verify email"}
                    </button>
                    {verifyError && <p className="form-status err">✗ {verifyError}</p>}

                    <div style={{ marginTop: 8 }}>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={sendVerificationCode}
                        disabled={resendStatus === "sending"}
                      >
                        {resendStatus === "sending" ? "Sending..." : "Resend code"}
                      </button>
                      {resendStatus && resendStatus !== "sending" && (
                        <p className="form-status ok">✓ {resendStatus}</p>
                      )}
                    </div>
                  </div>
                )}
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
