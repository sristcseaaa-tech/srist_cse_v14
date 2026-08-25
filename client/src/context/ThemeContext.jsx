import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "../api.js";

const ThemeContext = createContext({ mode: "light", refreshTheme: () => {} });

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState("light");

  function refreshTheme() {
    api
      .getContentSection("theme")
      .then(({ fields }) => {
        const value = fields?.mode?.value;
        setMode(value === "dark" ? "dark" : "light");
      })
      .catch(() => {}); // keep light if the DB/API isn't reachable
  }

  useEffect(() => {
    refreshTheme();
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", mode);
  }, [mode]);

  return (
    <ThemeContext.Provider value={{ mode, refreshTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
