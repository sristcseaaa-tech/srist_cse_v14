import React, { useState } from "react";
import { api } from "../api.js";

// Content-only (no <section> wrapper) — rendered inside ContactAndMap.jsx
// as the left column, alongside the campus map.
export default function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [status, setStatus] = useState(null); // "ok" | "err" | "sending" | null

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function submit(e) {
    e.preventDefault();
    setStatus("sending");
    try {
      await api.sendMessage(form);
      setStatus("ok");
      setForm({ name: "", email: "", phone: "", message: "" });
    } catch (err) {
      setStatus("err");
    }
  }

  return (
    <div className="contact-box">
      <div className="eyebrow">GET IN TOUCH</div>
      <h3 className="split-title">Ask us anything</h3>
      <form onSubmit={submit}>
        <div className="field">
          <label>Full name</label>
          <input required value={form.name} onChange={update("name")} placeholder="Your name" />
        </div>
        <div className="field">
          <label>Email</label>
          <input required type="email" value={form.email} onChange={update("email")} placeholder="you@example.com" />
        </div>
        <div className="field">
          <label>Phone (optional)</label>
          <input value={form.phone} onChange={update("phone")} placeholder="+91 ..." />
        </div>
        <div className="field">
          <label>Message</label>
          <textarea required value={form.message} onChange={update("message")} placeholder="Which course are you interested in?" />
        </div>
        <button type="submit" className="btn btn-glow" style={{ width: "100%", justifyContent: "center" }} disabled={status === "sending"}>
          {status === "sending" ? "Sending..." : "Send message"}
        </button>
        {status === "ok" && <p className="form-status ok">✓ Saved — we'll get back to you soon.</p>}
        {status === "err" && <p className="form-status err">✗ Couldn't reach the server. Is the API running?</p>}
      </form>
    </div>
  );
}
