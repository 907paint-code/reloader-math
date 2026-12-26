import { CALIBERS } from "../data/calibers";
import { getFactoryTier } from "../data/buildings";
import {
  buyExtraBench,
  focusBench,
  resolveBuildingQuery,
  setFactoryRunning,
  setNukeRunning,
  setRefineryRunning,
  unlockBuilding,
  unlockFactoryTier,
} from "./buildings";
import { catchUpLoading } from "./engine";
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
  'Commands: buy [qty|max], load, stop, pull, shoot [qty|all], shoot range, caliber [name], press, camdex, upgrade [tumbler|bulk|steel], brass, build [room|bench|factory|refinery|nuke], bench [n], property [1|2], contract, factory [tier|start|stop], reset, help';

export interface CommandOutcome extends ActionResult {
  requestReset?: boolean;
}

function caught(state: GameState, now: number): GameState {
  return catchUpLoading(state, now).state;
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

  if (verb === "press" || verb === "camdex") {
    return buyNextPress(state, now);
  }

  if (verb === "upgrade" || verb === "accessory") {
    return buyAccessory(state, arg, now);
  }

  if (verb === "brass" || verb === "scrounge") {
    return scroungeBrass(state, now);
  }

  if (verb === "build") {
    const current = caught(state, now);
    if (!arg || arg === "bench") {
      if (arg === "bench") return buyExtraBench(current, now);
      return unlockBuilding(current, current.buildings.reloadingRoom ? "armsFactory" : "reloadingRoom", now);
    }
    if (arg === "bench" || arg === "extra") return buyExtraBench(current, now);
    const building = resolveBuildingQuery(arg);
    if (!building || building === "garage") {
      return {
        ok: false,
        state: appendLog(current, "Try: build room, build bench, build factory, build refinery, or build nuke.", "warning", now),
      };
    }
    return unlockBuilding(current, building, now);
  }

  if (verb === "bench") {
    const current = caught(state, now);
    if (!arg || arg === "buy" || arg === "add") return buyExtraBench(current, now);
    const index = Number.parseInt(arg, 10);
    if (!Number.isFinite(index) || index < 1) {
      return {
        ok: false,
        state: appendLog(current, "Try: bench 2, or bench buy.", "warning", now),
      };
    }
    return focusBench(current, index - 1, now);
  }

  if (verb === "property") {
    const current = caught(state, now);
    const id = arg === "2" || arg === "two" ? "property2" : "property1";
    return unlockBuilding(current, id, now);
  }

  if (verb === "contract") {
    return unlockBuilding(caught(state, now), "govContract", now);
  }

  if (verb === "factory") {
    const current = caught(state, now);
    if (!arg) return unlockBuilding(current, "armsFactory", now);
    if (arg === "start" || arg === "stop") {
      const running = current.factoryLines.find((line) => line.running) ?? current.factoryLines.find((line) => line.unlocked);
      if (!running) {
        return { ok: false, state: appendLog(current, "No factory tier is unlocked yet.", "warning", now) };
      }
      return setFactoryRunning(current, running.tierId, arg === "start", now);
    }
    const tier = getFactoryTier(arg) ?? getFactoryTier(arg.replace(/\s+/g, ""));
    if (!tier) {
      if (arg === "refinery") return setRefineryRunning(current, !current.refineryRunning, now);
      if (arg === "nuke") return setNukeRunning(current, !current.nukeRunning, now);
      return {
        ok: false,
        state: appendLog(current, "Try: factory, factory frag, factory start, or factory stop.", "warning", now),
      };
    }
    const line = current.factoryLines.find((entry) => entry.tierId === tier.id);
    if (line?.unlocked) return setFactoryRunning(current, tier.id, !line.running, now);
    return unlockFactoryTier(current, tier.id, now);
  }

  if (verb === "reset") {
    return { ok: true, state, requestReset: true };
  }

  return {
    ok: false,
    state: appendLog(state, `Unknown command "${raw.trim()}". Type "help" for commands.`, "warning", now),
  };
}
