import React, { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { authApi } from "../authApi.js";
import PasswordField from "../components/PasswordField.jsx";

// Reads a File into a base64 data URL (what the server stores/returns).
function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.readAsDataURL(file);
  });
}

export default function Profile() {
  const { user, token, loading, isLoggedIn, updateUser, uploadProfilePhoto, removeProfilePhoto, setBirthday } = useAuth();

  // Inline fallback for setting a birthday from here, in case the person
  // dismissed the post-login BirthdayPrompt earlier — the change-password
  // form below is locked until a birthday is on file.
  const [birthdayValue, setBirthdayValue] = useState("");
  const [birthdayStatus, setBirthdayStatus] = useState(null);
  const [birthdayBusy, setBirthdayBusy] = useState(false);

  async function saveBirthday(e) {
    e.preventDefault();
    setBirthdayStatus(null);
    if (!birthdayValue) return;
    setBirthdayBusy(true);
    try {
      await setBirthday(birthdayValue);
    } catch (err) {
      setBirthdayStatus({ ok: false, msg: err.message });
    } finally {
      setBirthdayBusy(false);
    }
  }

  const [profileForm, setProfileForm] = useState({ name: "", email: "" });
  const [profileStatus, setProfileStatus] = useState(null);
  const [profileBusy, setProfileBusy] = useState(false);

  // ---- Profile photo ----
  const fileInputRef = useRef(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoStatus, setPhotoStatus] = useState(null);

  const [pwForm, setPwForm] = useState({ birthday: "", currentPassword: "", newPassword: "", confirmPassword: "" });
  const [pwStatus, setPwStatus] = useState(null);
  const [pwBusy, setPwBusy] = useState(false);

  // Step 2 of changing the password: shown after the current password has
  // been verified server-side and a 6-digit code has been emailed.
  const [pwOtpStage, setPwOtpStage] = useState(false);
  const [pwOtpCode, setPwOtpCode] = useState("");
  const [pwOtpStatus, setPwOtpStatus] = useState(null);
  const [pwOtpBusy, setPwOtpBusy] = useState(false);
  const [pwOtpResendStatus, setPwOtpResendStatus] = useState(null);

  useEffect(() => {
    if (user) setProfileForm({ name: user.name || "", email: user.email || "" });
  }, [user]);

  if (!loading && !isLoggedIn) return <Navigate to="/sign-in" replace />;

  async function saveProfile(e) {
    e.preventDefault();
    setProfileStatus(null);
    setProfileBusy(true);
    try {
      const { user: updated } = await authApi.updateProfile(profileForm, token);
      updateUser(updated);
      setProfileStatus({ ok: true, msg: "Profile updated." });
    } catch (err) {
      setProfileStatus({ ok: false, msg: err.message });
    } finally {
      setProfileBusy(false);
    }
  }

  // Step 1: verify the current password server-side and get a 6-digit code
  // emailed. The new password isn't applied yet — that happens in
  // confirmPasswordOtp() below, once the code is confirmed.
  async function savePassword(e) {
    e.preventDefault();
    setPwStatus(null);

    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwStatus({ ok: false, msg: "New password and confirmation don't match." });
      return;
    }
    if (pwForm.newPassword.length < 6) {
      setPwStatus({ ok: false, msg: "New password must be at least 6 characters." });
      return;
    }

    setPwBusy(true);
    try {
      const { message } = await authApi.requestPasswordOtp(
        { currentPassword: pwForm.currentPassword, birthday: pwForm.birthday },
        token
      );
      setPwOtpStage(true);
      setPwOtpStatus({ ok: true, msg: message || "We emailed you a 6-digit code." });
    } catch (err) {
      setPwStatus({ ok: false, msg: err.message });
    } finally {
      setPwBusy(false);
    }
  }

  // Step 2: submit the emailed code together with the new password to
  // actually apply the change.
  async function confirmPasswordOtp(e) {
    e.preventDefault();
    setPwOtpStatus(null);
    setPwOtpBusy(true);
    try {
      await authApi.verifyPasswordOtp({ otp: pwOtpCode, newPassword: pwForm.newPassword }, token);
      setPwStatus({ ok: true, msg: "Password changed." });
      setPwForm({ birthday: "", currentPassword: "", newPassword: "", confirmPassword: "" });
      setPwOtpStage(false);
      setPwOtpCode("");
      setPwOtpResendStatus(null);
    } catch (err) {
      setPwOtpStatus({ ok: false, msg: err.message });
    } finally {
      setPwOtpBusy(false);
    }
  }

  async function resendPasswordOtp() {
    setPwOtpResendStatus("sending");
    try {
      const { message } = await authApi.requestPasswordOtp(
        { currentPassword: pwForm.currentPassword, birthday: pwForm.birthday },
        token
      );
      setPwOtpResendStatus(message || "Code re-sent.");
    } catch (err) {
      setPwOtpResendStatus(err.message || "Could not resend the code.");
    }
  }

  function cancelPasswordOtp() {
    setPwOtpStage(false);
    setPwOtpCode("");
    setPwOtpStatus(null);
    setPwOtpResendStatus(null);
  }

  async function handlePhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoStatus(null);

    if (!file.type.startsWith("image/")) {
      setPhotoStatus({ ok: false, msg: "Please choose an image file." });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setPhotoStatus({ ok: false, msg: "Image is too large. Please use a photo under 2MB." });
      return;
    }

    setPhotoBusy(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      await uploadProfilePhoto(dataUrl);
      setPhotoStatus({ ok: true, msg: "Profile photo updated." });
    } catch (err) {
      setPhotoStatus({ ok: false, msg: err.message });
    } finally {
      setPhotoBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleRemovePhoto() {
    setPhotoBusy(true);
    setPhotoStatus(null);
    try {
      await removeProfilePhoto();
      setPhotoStatus({ ok: true, msg: "Profile photo removed." });
    } catch (err) {
      setPhotoStatus({ ok: false, msg: err.message });
    } finally {
      setPhotoBusy(false);
    }
  }

  if (loading || !user) return null;

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card profile-card">
          <div className="eyebrow" style={{ justifyContent: "center" }}>YOUR ACCOUNT</div>
          <h2 className="auth-title">Profile</h2>
          <p className="auth-sub">Update your photo, name/email, or change your password.</p>

          {/* ---------- Profile photo ---------- */}
          <div className="profile-photo-section">
            <div className="profile-photo-avatar">
              {user.profileImage ? (
                <img src={user.profileImage} alt="Your profile" />
              ) : (
                <span className="profile-photo-initial">{(user.name || "?").trim().charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div className="profile-photo-actions">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png, image/jpeg, image/gif, image/webp"
                onChange={handlePhotoChange}
                style={{ display: "none" }}
                id="profile-photo-input"
              />
              <button
                type="button"
                className="btn btn-solid"
                onClick={() => fileInputRef.current?.click()}
                disabled={photoBusy}
              >
                {photoBusy ? "Uploading..." : user.profileImage ? "Change photo" : "Upload photo"}
              </button>
              {user.profileImage && (
                <button type="button" className="link-btn" onClick={handleRemovePhoto} disabled={photoBusy}>
                  Remove photo
                </button>
              )}
            </div>
            {photoStatus && (
              <p className={`form-status ${photoStatus.ok ? "ok" : "err"}`}>
                {photoStatus.ok ? "✓ " : "✗ "}{photoStatus.msg}
              </p>
            )}
          </div>

          <div className="profile-divider" />

          {/* ---------- Profile info ---------- */}
          <form onSubmit={saveProfile}>
            <div className="field">
              <label>Full name</label>
              <input
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="field">
              <label>Email</label>
              <input
                required
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
            <button type="submit" className="btn btn-glow" style={{ width: "100%", justifyContent: "center" }} disabled={profileBusy}>
              {profileBusy ? "Saving..." : "Save profile"}
            </button>
            {profileStatus && (
              <p className={`form-status ${profileStatus.ok ? "ok" : "err"}`}>
                {profileStatus.ok ? "✓ " : "✗ "}{profileStatus.msg}
              </p>
            )}
          </form>

          <div className="profile-divider" />

          {/* ---------- Change password (verified against current password + email OTP) ---------- */}
          <h3 className="profile-subtitle">Change password</h3>

          {pwOtpStage ? (
            <form onSubmit={confirmPasswordOtp}>
              <p className="auth-sub" style={{ marginTop: 0 }}>
                We emailed a 6-digit code to <strong>{user.email}</strong>. Enter it to confirm the change.
              </p>
              <div className="field">
                <label>6-digit code</label>
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  autoFocus
                  value={pwOtpCode}
                  onChange={(e) => setPwOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="123456"
                  style={{ letterSpacing: "6px", fontSize: "18px", textAlign: "center" }}
                />
              </div>
              <button
                type="submit"
                className="btn btn-solid"
                style={{ width: "100%", justifyContent: "center" }}
                disabled={pwOtpBusy || pwOtpCode.length !== 6}
              >
                {pwOtpBusy ? "Confirming..." : "Confirm password change"}
              </button>
              {pwOtpStatus && (
                <p className={`form-status ${pwOtpStatus.ok ? "ok" : "err"}`}>
                  {pwOtpStatus.ok ? "✓ " : "✗ "}{pwOtpStatus.msg}
                </p>
              )}

              <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between" }}>
                <button type="button" className="link-btn" onClick={cancelPasswordOtp}>
                  ← Cancel
                </button>
                <button
                  type="button"
                  className="link-btn"
                  onClick={resendPasswordOtp}
                  disabled={pwOtpResendStatus === "sending"}
                >
                  {pwOtpResendStatus === "sending" ? "Sending..." : "Resend code"}
                </button>
              </div>
              {pwOtpResendStatus && pwOtpResendStatus !== "sending" && (
                <p className="form-status ok">✓ {pwOtpResendStatus}</p>
              )}
            </form>
          ) : !user.birthday ? (
            /* No birthday on file yet — the change-password form is locked
               until one is set, since birthday is checked as a second
               factor server-side. (Normally set right after login via the
               BirthdayPrompt; this is just a fallback if that was skipped.) */
            <form onSubmit={saveBirthday}>
              <p className="auth-sub" style={{ marginTop: 0 }}>
                Add a birthday to your account first — it's needed to verify it's you before a
                password change is allowed.
              </p>
              <div className="field">
                <label>Birthday</label>
                <input
                  required
                  type="date"
                  value={birthdayValue}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setBirthdayValue(e.target.value)}
                />
              </div>
              <button
                type="submit"
                className="btn btn-solid"
                style={{ width: "100%", justifyContent: "center" }}
                disabled={birthdayBusy}
              >
                {birthdayBusy ? "Saving..." : "Save birthday"}
              </button>
              {birthdayStatus && (
                <p className={`form-status ${birthdayStatus.ok ? "ok" : "err"}`}>
                  {birthdayStatus.ok ? "✓ " : "✗ "}{birthdayStatus.msg}
                </p>
              )}
            </form>
          ) : (
            <form onSubmit={savePassword}>
              <div className="field">
                <label>Birthday</label>
                <input
                  required
                  type="date"
                  value={pwForm.birthday}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setPwForm((f) => ({ ...f, birthday: e.target.value }))}
                />
              </div>
              <div className="field">
                <label>Current password</label>
                <PasswordField
                  required
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm((f) => ({ ...f, currentPassword: e.target.value }))}
                  placeholder="Enter your current password to verify it's you"
                />
              </div>
              <div className="field">
                <label>New password</label>
                <PasswordField
                  required
                  minLength={6}
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))}
                  placeholder="At least 6 characters"
                />
              </div>
              <div className="field">
                <label>Confirm new password</label>
                <PasswordField
                  required
                  minLength={6}
                  value={pwForm.confirmPassword}
                  onChange={(e) => setPwForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                />
              </div>
              <button type="submit" className="btn btn-solid" style={{ width: "100%", justifyContent: "center" }} disabled={pwBusy}>
                {pwBusy ? "Sending code..." : "Change password"}
              </button>
              {pwStatus && (
                <p className={`form-status ${pwStatus.ok ? "ok" : "err"}`}>
                  {pwStatus.ok ? "✓ " : "✗ "}{pwStatus.msg}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
