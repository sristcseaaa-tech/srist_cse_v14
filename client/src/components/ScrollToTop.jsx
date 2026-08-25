import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// React Router does NOT reset scroll position on navigation by default —
// so going from a short page (like Sign In) back to Home could leave you
// scrolled halfway down, looking like "a different homepage". This fixes it:
// scroll to top on every route change, except when the URL has a #hash
// (Home.jsx's own hash-scroll effect handles that case).
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname, hash]);

  return null;
}
