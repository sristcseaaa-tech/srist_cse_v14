import { useEffect } from "react";
import { api } from "../api.js";

// Maps a "brand" content field key straight onto its CSS custom property
// name, so a hex code saved in Customize → "Brand Colors" instantly
// re-colors every page (buttons, cards, dots, headings, marquee, etc.)
// that already references var(--coral), var(--teal), and so on.
const CSS_VAR_MAP = {
  coral: "--coral",
  amber: "--amber",
  teal: "--teal",
  violet: "--violet",
  blue: "--blue",
  green: "--green",
  ink: "--ink"
};

const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

// Renders nothing — it just keeps <html> in sync with the saved brand
// colors. Mounted once in App.jsx so it applies on every route, not only
// the homepage.
export default function BrandStyle() {
  useEffect(() => {
    api
      .getContentSection("brand")
      .then(({ fields }) => {
        if (!fields) return;
        Object.entries(CSS_VAR_MAP).forEach(([key, cssVar]) => {
          const value = fields[key]?.value;
          if (value && HEX_RE.test(value)) {
            document.documentElement.style.setProperty(cssVar, value);
          }
        });
      })
      .catch(() => {
        // DB/API not reachable yet — keep the built-in palette from index.css
      });
  }, []);

  return null;
}
