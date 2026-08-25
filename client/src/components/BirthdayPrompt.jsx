import React, { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";

// Shown as a "2nd step" right after login — but only to a signed-in,
// already-known account (never to a guest / logged-out visitor, since
// there's no user record to attach a birthday to). It only appears while
// the account has no birthday on file yet; once set, it never shows again.
// The birthday collected here becomes a required second factor for
// changing the password later (see Profile.jsx).
export default function BirthdayPrompt() {
  const { isLoggedIn, loading, user, setBirthday } = useAuth();
  const [value, setValue] = useState("");
  const [dismissed, setDismissed] = useState(false);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  const shouldShow = !loading && isLoggedIn && user && !user.birthday && !dismissed;
  if (!shouldShow) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus(null);
    if (!value) {
      setStatus({ ok: false, msg: "Please choose a date." });
      return;
    }
    setBusy(true);
    try {
      await setBirthday(value);
    } catch (err) {
      setStatus({ ok: false, msg: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="birthday-prompt-overlay" role="dialog" aria-modal="true" aria-label="Add your birthday">
      <div className="birthday-prompt-card">
        <button
          type="button"
          className="birthday-prompt-close"
          aria-label="Remind me later"
          onClick={() => setDismissed(true)}
        >
          ×
        </button>
        <div className="eyebrow" style={{ justifyContent: "center" }}>ONE QUICK THING</div>
        <h3 className="auth-title" style={{ fontSize: 19 }}>Add your birthday</h3>
        <p className="auth-sub">
          We don't have a birthday on file for your account yet. It's used to verify it's really
          you whenever you change your password — add it once and you won't be asked again.
        </p>
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Birthday</label>
            <input
              required
              type="date"
              value={value}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setValue(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="btn btn-solid"
            style={{ width: "100%", justifyContent: "center" }}
            disabled={busy}
          >
            {busy ? "Saving..." : "Save birthday"}
          </button>
          {status && (
            <p className={`form-status ${status.ok ? "ok" : "err"}`}>
              {status.ok ? "✓ " : "✗ "}{status.msg}
            </p>
          )}
        </form>
        <button type="button" className="link-btn birthday-prompt-later" onClick={() => setDismissed(true)}>
          Remind me later
        </button>
      </div>
    </div>
  );
}
