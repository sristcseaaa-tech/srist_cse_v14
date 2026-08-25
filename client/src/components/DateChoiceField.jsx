import React from "react";

function fmt(value) {
  if (!value) return "";
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

function toISODate(d) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

// A better date field than a bare <input type="date">: it's still a native
// calendar picker (so it's "automatic" — no typing, no format mistakes),
// but adds one-tap quick choices (Today / Tomorrow / Next week) and a
// readable preview of whatever got picked. Value is always kept as a plain
// "YYYY-MM-DD" string, same shape a native date input already produces.
export default function DateChoiceField({ label, value, onChange, required, allowClear = true }) {
  const chip = (v, text) => (
    <button
      type="button"
      className={`date-chip ${value === v ? "active" : ""}`}
      onClick={() => onChange(v)}
    >
      {text}
    </button>
  );

  return (
    <div className="field date-choice-field">
      {label && <label>{label}</label>}
      <div className="date-choice-row">
        <input
          type="date"
          required={required}
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
        />
        <div className="date-chip-row">
          {chip(addDays(0), "Today")}
          {chip(addDays(1), "Tomorrow")}
          {chip(addDays(7), "Next week")}
          {allowClear && value && (
            <button type="button" className="date-chip date-chip-clear" onClick={() => onChange("")}>
              Clear
            </button>
          )}
        </div>
      </div>
      {value && <p className="date-choice-preview">Selected: {fmt(value)}</p>}
    </div>
  );
}
