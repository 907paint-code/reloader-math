import { STORAGE_KEY, THEME_STORAGE_KEY, WELCOME_BACK_MIN_MS } from "../data/constants";
import { applyOfflineProgress, welcomeBackMessage } from "../game/engine";
import { applyMilestones } from "../game/milestones";
import { appendLog, createInitialState, sanitizeState } from "../game/state";
import type { GameState, OfflineReport, ThemePreference } from "../game/types";

export interface HydratedGame {
  state: GameState;
  report: OfflineReport | null;
  welcomeMessage: string | null;
}

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadSavedState(now = Date.now()): GameState | null {
  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return sanitizeState(JSON.parse(raw) as unknown, now);
  } catch {
    return null;
  }
}

export function saveState(state: GameState): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Quota or private-mode failures should not crash the bench.
  }
}

export function clearSavedState(): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage failures on reset.
  }
}

export function hydrateGame(now = Date.now()): HydratedGame {
  const saved = loadSavedState(now);
  if (!saved) {
    const state = createInitialState(now);
    saveState(state);
    return { state, report: null, welcomeMessage: null };
  }

  const progressed = applyOfflineProgress(saved, now);
  const state = applyMilestones(progressed.state, now).state;
  const report = progressed.report;
  const shouldAnnounce = report.elapsedMs >= WELCOME_BACK_MIN_MS;
  const welcomeMessage = shouldAnnounce ? welcomeBackMessage(report) : null;
  const nextState = welcomeMessage
    ? appendLog(state, welcomeMessage, report.roundsLoaded > 0 ? "success" : "neutral", now)
    : state;
  saveState(nextState);
  return {
    state: nextState,
    report: shouldAnnounce ? report : null,
    welcomeMessage,
  };
}

export function loadThemePreference(): ThemePreference {
  if (!canUseStorage()) return "system";
  const value = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (value === "light" || value === "dark" || value === "system") return value;
  return "system";
}

export function saveThemePreference(preference: ThemePreference): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Ignore storage failures for theme.
  }
}

let bootCache: HydratedGame | null = null;

export function bootGame(now = Date.now()): HydratedGame {
  if (!bootCache) {
    bootCache = hydrateGame(now);
  }
  return bootCache;
}

export function resetBootCache(): void {
  bootCache = null;
}
