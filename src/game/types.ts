export type LogTone = "neutral" | "success" | "warning";
export type BenchTab = "bench" | "calibers" | "presses" | "buildings" | "log";
export type ThemePreference = "system" | "light" | "dark";

export interface LogEntry {
  id: number;
  text: string;
  tone: LogTone;
  at: number;
}

export interface AccessoryState {
  tumbler: boolean;
  bulkRack: boolean;
  steelRack: boolean;
}

export type { MilestoneState } from "../data/milestones";

export interface BenchSlot {
  id: number;
  pressIndex: number;
  activeCaliberId: string;
  supplies: Record<string, number>;
  loaded: Record<string, number>;
  isLoading: boolean;
  lastTickAt: number;
}

export interface BuildingFlags {
  reloadingRoom: boolean;
  property1: boolean;
  armsFactory: boolean;
  govContract: boolean;
  property2: boolean;
  refinery: boolean;
  nukeFacility: boolean;
}

export interface FactoryLineState {
  tierId: string;
  unlocked: boolean;
  running: boolean;
  produced: number;
  lastTickAt: number;
}

export interface GameState {
  version: number;
  cash: number;
  pressIndex: number;
  ownedCalibers: string[];
  activeCaliberId: string;
  supplies: Record<string, number>;
  loaded: Record<string, number>;
  accessories: AccessoryState;
  milestones: import("../data/milestones").MilestoneState;
  isLoading: boolean;
  totalLoaded: number;
  totalShot: number;
  totalNetSaved: number;
  logs: LogEntry[];
  nextLogId: number;
  lastTickAt: number;
  benches: BenchSlot[];
  activeBenchId: number;
  buildings: BuildingFlags;
  factoryLines: FactoryLineState[];
  fuelRods: number;
  deterrentUnits: number;
  refineryRunning: boolean;
  refineryLastTickAt: number;
  nukeRunning: boolean;
  nukeLastTickAt: number;
  contractLastPayoutAt: number;
  suppliesShared: boolean;
}

export interface OfflineReport {
  elapsedMs: number;
  roundsLoaded: number;
  caliberId: string;
  wasLoading: boolean;
  ranOutOfSupplies: boolean;
  factoryCash?: number;
  contractCash?: number;
}

export interface ActionResult {
  state: GameState;
  ok: boolean;
}
