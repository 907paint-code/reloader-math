import { CALIBERS } from "../data/calibers";
import { appendLog } from "./state";
import {
  buyAccessory,
  buyMaxSupplies,
  buyNextPress,
  buySupplies,
  pullStroke,
  resolveCaliberQuery,
  scroungeBrass,
  selectOrBuyCaliber,
  setLoading,
  shootAllCalibers,
  shootRounds,
} from "./engine";
import type { ActionResult, GameState } from "./types";

export const HELP_TEXT =
  'Commands: buy [qty|max], load, stop, pull, shoot [qty|all], shoot range, caliber [name], press, upgrade [tumbler|bulk|steel], brass, reset, help';

export interface CommandOutcome extends ActionResult {
  requestReset?: boolean;
}

export function runCommand(state: GameState, raw: string, now = Date.now()): CommandOutcome {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return { state, ok: true };

  const parts = cleaned.split(/\s+/);
  const verb = parts[0];
  const arg = parts.slice(1).join(" ");

  if (verb === "help" || verb === "?") {
    return { ok: true, state: appendLog(state, HELP_TEXT, "neutral", now) };
  }

  if (verb === "buy" || verb === "supplies") {
    if (arg === "max") return buyMaxSupplies(state, now);
    const qty = arg ? Number.parseInt(arg, 10) : 100;
    if (!Number.isFinite(qty) || qty <= 0) {
      return {
        ok: false,
        state: appendLog(state, "Try: buy 100, buy 500, or buy max.", "warning", now),
      };
    }
    return buySupplies(state, qty, now);
  }

  if (verb === "load" || verb === "start") {
    return setLoading(state, true, now);
  }

  if (verb === "stop" || verb === "pause") {
    return setLoading(state, false, now);
  }

  if (verb === "pull" || verb === "stroke") {
    return pullStroke(state, now);
  }

  if (verb === "shoot" || verb === "range") {
    if (verb === "range" || arg === "range" || arg === "day") {
      return shootAllCalibers(state, now);
    }
    if (arg === "all") {
      return shootRounds(state, undefined, now);
    }
    if (!arg) {
      return shootRounds(state, undefined, now);
    }
    const qty = Number.parseInt(arg, 10);
    if (!Number.isFinite(qty) || qty <= 0) {
      return {
        ok: false,
        state: appendLog(state, "Try: shoot, shoot 50, shoot all, or shoot range.", "warning", now),
      };
    }
    return shootRounds(state, qty, now);
  }

  if (verb === "caliber" || verb === "cal" || verb === "swap") {
    const match = resolveCaliberQuery(arg);
    if (!match || !arg) {
      return {
        ok: false,
        state: appendLog(
          state,
          `Calibers: ${CALIBERS.map((caliber) => caliber.id).join(", ")}.`,
          "warning",
          now,
        ),
      };
    }
    return selectOrBuyCaliber(state, match.id, now);
  }

  if (verb === "press") {
    return buyNextPress(state, now);
  }

  if (verb === "upgrade" || verb === "accessory") {
    return buyAccessory(state, arg, now);
  }

  if (verb === "brass" || verb === "scrounge") {
    return scroungeBrass(state, now);
  }

  if (verb === "reset") {
    return { ok: true, state, requestReset: true };
  }

  return {
    ok: false,
    state: appendLog(state, `Unknown command "${raw.trim()}". Type "help" for commands.`, "warning", now),
  };
}
