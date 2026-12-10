"use client";

import { useEffect, useState } from "react";
import { IconMoon, IconSun } from "./Icons";

export type Theme = "warm" | "sand";

/**
 * Tema inicial de la aplicación. Cámbialo aquí para fijar otro por defecto
 * (los colores de cada tema están en app/globals.css).
 */
export const DEFAULT_THEME: Theme = "warm";

const STORAGE_KEY = "calc-theme";

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
}

function readStoredTheme(): Theme {
  if (typeof window === "undefined") return DEFAULT_THEME;
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === "warm" || stored === "sand" ? stored : DEFAULT_THEME;
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(readStoredTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  function choose(next: Theme) {
    setTheme(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }

  return (
    <div className="seg" role="group" aria-label="Cambiar tema de color">
      <button
        type="button"
        suppressHydrationWarning
        className="seg-btn inline-flex items-center gap-1.5"
        data-active={theme === "warm"}
        aria-pressed={theme === "warm"}
        onClick={() => choose("warm")}
      >
        <IconMoon size={15} />
        <span className="hidden sm:inline">Oscuro</span>
      </button>
      <button
        type="button"
        suppressHydrationWarning
        className="seg-btn inline-flex items-center gap-1.5"
        data-active={theme === "sand"}
        aria-pressed={theme === "sand"}
        onClick={() => choose("sand")}
      >
        <IconSun size={15} />
        <span className="hidden sm:inline">Claro</span>
      </button>
    </div>
  );
}
