export type LogTone = "neutral" | "success" | "warning";
export type BenchTab = "bench" | "calibers" | "presses" | "log";
export type ThemePreference = "system" | "light" | "dark";

export interface LogEntry {
  id: number;
  text: string;
  tone: LogTone;
  at: number;
}

export interface GameState {
  version: number;
  cash: number;
  pressIndex: number;
  ownedCalibers: string[];
  activeCaliberId: string;
  supplies: Record<string, number>;
  loaded: Record<string, number>;
  isLoading: boolean;
  totalLoaded: number;
  totalShot: number;
  totalNetSaved: number;
  logs: LogEntry[];
  nextLogId: number;
  lastTickAt: number;
}

export interface OfflineReport {
  elapsedMs: number;
  roundsLoaded: number;
  caliberId: string;
  wasLoading: boolean;
  ranOutOfSupplies: boolean;
}

export interface ActionResult {
  state: GameState;
  ok: boolean;
}
