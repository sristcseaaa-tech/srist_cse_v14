import React, { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

// Standalone email-verification page — enter the 6-digit code that was
// emailed at signup / when an admin created your account. Pre-fills the
// email if it's present in the URL (?email=you@example.com), same as the
// inline verify step shown on /sign-in after a blocked login attempt.
export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const { verifyEmailOtp, resendVerification } = useAuth();

  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [otp, setOtp] = useState("");
  const [status, setStatus] = useState("idle"); // "idle" | "verifying" | "success" | "error"
  const [message, setMessage] = useState(null);
  const [resendStatus, setResendStatus] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setStatus("verifying");
    setMessage(null);
    try {
      const data = await verifyEmailOtp({ email, otp });
      setStatus("success");
      setMessage(data.message || "Email verified successfully. You can now log in.");
    } catch (err) {
      setStatus("error");
      setMessage(err.message || "That code is invalid or has expired.");
    }
  }

  async function handleResend() {
    setResendStatus("sending");
    try {
      const { message: msg } = await resendVerification(email);
      setResendStatus(msg || "A new code has been sent.");
    } catch (err) {
      setResendStatus(err.message || "Could not resend the code.");
    }
  }

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card">
          <div className="eyebrow" style={{ justifyContent: "center" }}>
            ACCOUNT VERIFICATION
          </div>
          <h2 className="auth-title">Verify your email</h2>
          <p className="auth-sub" style={{ textAlign: "center" }}>
            Enter the 6-digit code we emailed you to activate your account.
          </p>

          {status === "success" ? (
            <>
              <p className="form-status ok" style={{ textAlign: "center" }}>✓ {message}</p>
              <p className="auth-switch" style={{ textAlign: "center" }}>
                <Link to="/sign-in" className="link-btn">Go to log in</Link>
              </p>
            </>
          ) : (
            <form onSubmit={submit}>
              <div className="field">
                <label>Email</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <div className="field">
                <label>6-digit code</label>
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="123456"
                  style={{ letterSpacing: "6px", fontSize: "18px", textAlign: "center" }}
                />
              </div>
              <button
                type="submit"
                className="btn btn-glow"
                style={{ width: "100%", justifyContent: "center" }}
                disabled={status === "verifying" || otp.length !== 6}
              >
                {status === "verifying" ? "Verifying..." : "Verify email"}
              </button>
              {status === "error" && <p className="form-status err">✗ {message}</p>}

              <div style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="link-btn"
                  onClick={handleResend}
                  disabled={!email || resendStatus === "sending"}
                >
                  {resendStatus === "sending" ? "Sending..." : "Resend code"}
                </button>
                {resendStatus && resendStatus !== "sending" && (
                  <p className="form-status ok">✓ {resendStatus}</p>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
