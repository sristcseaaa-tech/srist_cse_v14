import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function LogOut() {
  const { logout, isLoggedIn } = useAuth();
  const [done, setDone] = useState(false);

  useEffect(() => {
    logout().finally(() => setDone(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="auth-page">
      <div className="wrap">
        <div className="auth-card">
          <div className="eyebrow">SEE YOU SOON</div>
          <h2 className="auth-title">{done ? "You've been logged out" : "Logging out..."}</h2>
          <p className="auth-sub">
            {done
              ? "Your session has ended. You can log back in any time."
              : "Just a moment."}
          </p>
          {done && (
            <div className="hero-actions" style={{ justifyContent: "center" }}>
              <Link to="/" className="btn btn-solid">Back to Home</Link>
              <Link to="/log-in" className="btn btn-glow">Log In Again</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
