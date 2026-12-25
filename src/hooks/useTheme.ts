import { useEffect, useState } from "react";
import { loadThemePreference, saveThemePreference } from "../persist/storage";
import type { ThemePreference } from "../game/types";

function systemPrefersDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function resolveTheme(preference: ThemePreference): "light" | "dark" {
  if (preference === "system") return systemPrefersDark() ? "dark" : "light";
  return preference;
}

export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>(() =>
    typeof window === "undefined" ? "system" : loadThemePreference(),
  );
  const [resolved, setResolved] = useState<"light" | "dark">(() =>
    typeof window === "undefined" ? "light" : resolveTheme(loadThemePreference()),
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const next = resolveTheme(preference);
      setResolved(next);
      document.documentElement.dataset.theme = next;
      document.documentElement.style.colorScheme = next;
    };
    apply();
    saveThemePreference(preference);
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [preference]);

  const cycleTheme = () => {
    setPreference((current) => {
      if (current === "system") return resolved === "dark" ? "light" : "dark";
      return current === "dark" ? "light" : "dark";
    });
  };

  return { preference, resolved, cycleTheme, setPreference };
}
