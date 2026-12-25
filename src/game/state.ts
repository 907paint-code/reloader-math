import { emptyAccessories, type AccessoryState } from "../data/accessories";
import { emptyMilestones, MILESTONES, type MilestoneState } from "../data/milestones";
import { CALIBERS, STARTER_CALIBER_ID, emptyCaliberMap, getCaliber } from "../data/calibers";
import { PRESSES } from "../data/presses";
import {
  LOG_LIMIT,
  SAVE_VERSION,
  STARTING_CASH,
  STARTER_SUPPLIES,
} from "../data/constants";
import type { GameState, LogEntry, LogTone } from "./types";

export function createInitialState(now = Date.now()): GameState {
  return {
    version: SAVE_VERSION,
    cash: STARTING_CASH,
    pressIndex: 0,
    ownedCalibers: [STARTER_CALIBER_ID],
    activeCaliberId: STARTER_CALIBER_ID,
    supplies: emptyCaliberMap(STARTER_SUPPLIES),
    loaded: emptyCaliberMap(0),
    accessories: emptyAccessories(),
    milestones: emptyMilestones(),
    isLoading: false,
    totalLoaded: 0,
    totalShot: 0,
    totalNetSaved: 0,
    logs: [
      {
        id: 1,
        at: now,
        tone: "neutral",
        text: "Bench set up: Single Stage press, 9mm dies, $150.00 cash, and 50 rounds of starter supplies. Load ammo, then shoot it at the range to collect your savings.",
      },
    ],
    nextLogId: 2,
    lastTickAt: now,
  };
}

export function appendLog(
  state: GameState,
  text: string,
  tone: LogTone = "neutral",
  now = Date.now(),
): GameState {
  const entry: LogEntry = {
    id: state.nextLogId,
    text,
    tone,
    at: now,
  };
  return {
    ...state,
    logs: [entry, ...state.logs].slice(0, LOG_LIMIT),
    nextLogId: state.nextLogId + 1,
  };
}

function asFiniteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asCountMap(value: unknown, fallback: Record<string, number>): Record<string, number> {
  const next = { ...fallback };
  if (!value || typeof value !== "object") return next;
  const source = value as Record<string, unknown>;
  for (const caliber of CALIBERS) {
    const count = source[caliber.id];
    next[caliber.id] =
      typeof count === "number" && Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  }
  return next;
}

export function sanitizeState(raw: unknown, now = Date.now()): GameState | null {
  if (!raw || typeof raw !== "object") return null;
  const source = raw as Partial<GameState>;
  const fallback = createInitialState(now);

  const owned = Array.isArray(source.ownedCalibers)
    ? source.ownedCalibers.filter((id): id is string =>
        typeof id === "string" && CALIBERS.some((caliber) => caliber.id === id),
      )
    : fallback.ownedCalibers;
  if (!owned.includes(STARTER_CALIBER_ID)) {
    owned.unshift(STARTER_CALIBER_ID);
  }

  const activeCaliberId =
    typeof source.activeCaliberId === "string" && owned.includes(source.activeCaliberId)
      ? source.activeCaliberId
      : STARTER_CALIBER_ID;

  const pressIndex = Math.max(
    0,
    Math.min(PRESSES.length - 1, Math.floor(asFiniteNumber(source.pressIndex, 0))),
  );

  const logs = Array.isArray(source.logs)
    ? source.logs
        .filter((entry): entry is LogEntry => {
          return (
            !!entry &&
            typeof entry === "object" &&
            typeof entry.id === "number" &&
            typeof entry.text === "string"
          );
        })
        .slice(0, LOG_LIMIT)
        .map((entry): LogEntry => ({
          id: entry.id,
          text: entry.text,
          tone:
            entry.tone === "success" || entry.tone === "warning" ? entry.tone : "neutral",
          at: asFiniteNumber(entry.at, now),
        }))
    : fallback.logs;

  const nextLogId = Math.max(
    asFiniteNumber(source.nextLogId, 2),
    ...logs.map((entry) => entry.id + 1),
    2,
  );

  return {
    version: SAVE_VERSION,
    cash: Math.max(0, roundCash(asFiniteNumber(source.cash, fallback.cash))),
    pressIndex,
    ownedCalibers: owned,
    activeCaliberId,
    supplies: asCountMap(source.supplies, emptyCaliberMap(0)),
    loaded: asCountMap(source.loaded, emptyCaliberMap(0)),
    accessories: asAccessories(source.accessories),
    milestones: asMilestones(source.milestones),
    isLoading: Boolean(source.isLoading),
    totalLoaded: Math.max(0, Math.floor(asFiniteNumber(source.totalLoaded, 0))),
    totalShot: Math.max(0, Math.floor(asFiniteNumber(source.totalShot, 0))),
    totalNetSaved: roundCash(asFiniteNumber(source.totalNetSaved, 0)),
    logs: logs.length > 0 ? logs : fallback.logs,
    nextLogId,
    lastTickAt: asFiniteNumber(source.lastTickAt, now),
  };
}

function asMilestones(value: unknown): MilestoneState {
  const next = emptyMilestones();
  if (!value || typeof value !== "object") return next;
  const source = value as Partial<MilestoneState>;
  for (const entry of MILESTONES) {
    next[entry.id] = Boolean(source[entry.id]);
  }
  return next;
}

function asAccessories(value: unknown): AccessoryState {
  const next = emptyAccessories();
  if (!value || typeof value !== "object") return next;
  const source = value as Partial<AccessoryState>;
  next.tumbler = Boolean(source.tumbler);
  next.bulkRack = Boolean(source.bulkRack);
  next.steelRack = Boolean(source.steelRack);
  return next;
}

function roundCash(value: number): number {
  return Math.round(value * 100) / 100;
}

export function activeCaliberOf(state: GameState) {
  return getCaliber(state.activeCaliberId);
}
