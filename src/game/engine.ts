import {
  ACCESSORIES,
  findAccessory,
  getAccessory,
  nextAccessory,
  type AccessoryId,
} from "../data/accessories";
import { CALIBERS, findCaliber, getCaliber, netPerRound } from "../data/calibers";
import { getPress, nextPress, PRESSES } from "../data/presses";
import { SCROUNGE_BRASS_QTY } from "../data/constants";
import { fmtDuration, fmtInt, fmtMoney, roundMoney } from "./format";
import { appendLog, createInitialState } from "./state";
import type { ActionResult, GameState, OfflineReport } from "./types";

function cloneCounts(map: Record<string, number>): Record<string, number> {
  return { ...map };
}

function withCash(state: GameState, cash: number): GameState {
  return { ...state, cash: Math.max(0, roundMoney(cash)) };
}

export function totalLoadedRounds(state: GameState): number {
  return CALIBERS.reduce((sum, caliber) => sum + (state.loaded[caliber.id] ?? 0), 0);
}

export function scroungeQty(state: GameState): number {
  return state.accessories.tumbler ? 35 : SCROUNGE_BRASS_QTY;
}

export function supplyUnitCost(state: GameState, reloadCost: number): number {
  return state.accessories.bulkRack ? reloadCost * 0.9 : reloadCost;
}

export function rangePayoutMultiplier(state: GameState): number {
  return state.accessories.steelRack ? 1.1 : 1;
}

export function pendingSavings(state: GameState): number {
  const multiplier = rangePayoutMultiplier(state);
  return roundMoney(
    CALIBERS.reduce(
      (sum, caliber) => sum + (state.loaded[caliber.id] ?? 0) * caliber.factoryPrice * multiplier,
      0,
    ),
  );
}

export function catchUpLoading(
  state: GameState,
  now = Date.now(),
): { state: GameState; roundsLoaded: number; elapsedMs: number; ranOutOfSupplies: boolean } {
  const elapsedMs = Math.max(0, now - state.lastTickAt);
  const press = getPress(state.pressIndex);
  const caliberId = state.activeCaliberId;
  const available = state.supplies[caliberId] ?? 0;

  if (!state.isLoading) {
    if (elapsedMs === 0) {
      return { state, roundsLoaded: 0, elapsedMs, ranOutOfSupplies: false };
    }
    return {
      state: { ...state, lastTickAt: now },
      roundsLoaded: 0,
      elapsedMs,
      ranOutOfSupplies: false,
    };
  }

  if (available <= 0) {
    if (elapsedMs === 0) {
      return { state, roundsLoaded: 0, elapsedMs, ranOutOfSupplies: true };
    }
    return {
      state: { ...state, lastTickAt: now },
      roundsLoaded: 0,
      elapsedMs,
      ranOutOfSupplies: true,
    };
  }

  if (elapsedMs < press.intervalMs) {
    return { state, roundsLoaded: 0, elapsedMs, ranOutOfSupplies: false };
  }

  const ticks = Math.floor(elapsedMs / press.intervalMs);
  const roundsLoaded = Math.min(available, ticks * press.batchPerTick);
  const remaining = available - roundsLoaded;
  const supplies = cloneCounts(state.supplies);
  const loaded = cloneCounts(state.loaded);
  supplies[caliberId] = remaining;
  loaded[caliberId] = (loaded[caliberId] ?? 0) + roundsLoaded;

  return {
    state: {
      ...state,
      supplies,
      loaded,
      totalLoaded: state.totalLoaded + roundsLoaded,
      lastTickAt: remaining <= 0 ? now : state.lastTickAt + ticks * press.intervalMs,
    },
    roundsLoaded,
    elapsedMs,
    ranOutOfSupplies: remaining <= 0,
  };
}

export function applyOfflineProgress(
  state: GameState,
  now = Date.now(),
): { state: GameState; report: OfflineReport } {
  const result = catchUpLoading(state, now);
  return {
    state: result.state,
    report: {
      elapsedMs: result.elapsedMs,
      roundsLoaded: result.roundsLoaded,
      caliberId: state.activeCaliberId,
      wasLoading: state.isLoading,
      ranOutOfSupplies: result.ranOutOfSupplies,
    },
  };
}

export function welcomeBackMessage(report: OfflineReport): string {
  const duration = fmtDuration(report.elapsedMs);
  const caliber = getCaliber(report.caliberId);
  if (report.roundsLoaded > 0) {
    const ranOut = report.ranOutOfSupplies
      ? " The press ran out of supplies while you were away."
      : "";
    return `Welcome back — the ${caliber.shortName} press loaded ${fmtInt(report.roundsLoaded)} rds over ${duration}.${ranOut}`;
  }
  if (report.wasLoading) {
    return `Welcome back — you were away ${duration}. The press was running, but no rounds were loaded.`;
  }
  return `Welcome back — the bench sat idle for ${duration}.`;
}

export function buySupplies(state: GameState, qty: number, now = Date.now()): ActionResult {
  const caught = catchUpLoading(state, now).state;
  if (!Number.isFinite(qty) || qty <= 0) {
    return {
      ok: false,
      state: appendLog(caught, "Buy a positive number of rounds, or use buy max.", "warning", now),
    };
  }

  const caliber = getCaliber(caught.activeCaliberId);
  const count = Math.floor(qty);
  const unitCost = supplyUnitCost(caught, caliber.reloadCost);
  const cost = roundMoney(count * unitCost);
  if (caught.cash + 0.0001 < cost) {
    return {
      ok: false,
      state: appendLog(
        caught,
        `Need ${fmtMoney(cost)} for ${fmtInt(count)} rds of ${caliber.shortName} supplies (you have ${fmtMoney(caught.cash)}).`,
        "warning",
        now,
      ),
    };
  }

  const supplies = cloneCounts(caught.supplies);
  supplies[caliber.id] = (supplies[caliber.id] ?? 0) + count;
  return {
    ok: true,
    state: appendLog(
      {
        ...withCash(caught, caught.cash - cost),
        supplies,
        lastTickAt: caught.isLoading && (caught.supplies[caliber.id] ?? 0) <= 0 ? now : caught.lastTickAt,
      },
      `Bought ${fmtInt(count)} rds of ${caliber.shortName} components for ${fmtMoney(cost)}.`,
      "neutral",
      now,
    ),
  };
}

export function buyMaxSupplies(state: GameState, now = Date.now()): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const caliber = getCaliber(caught.activeCaliberId);
  const maxQty = Math.floor((caught.cash + 0.0001) / supplyUnitCost(caught, caliber.reloadCost));
  if (maxQty <= 0) {
    return {
      ok: false,
      state: appendLog(
        caught,
        `Not enough cash for ${caliber.shortName} supplies. Shoot loaded ammo or pick up range brass.`,
        "warning",
        now,
      ),
    };
  }
  return buySupplies(caught, maxQty, now);
}

export function scroungeBrass(state: GameState, now = Date.now()): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const caliber = getCaliber(caught.activeCaliberId);
  const supplies = cloneCounts(caught.supplies);
  const hadNone = (supplies[caliber.id] ?? 0) <= 0;
  const qty = scroungeQty(caught);
  supplies[caliber.id] = (supplies[caliber.id] ?? 0) + qty;
  return {
    ok: true,
    state: appendLog(
      {
        ...caught,
        supplies,
        lastTickAt: caught.isLoading && hadNone ? now : caught.lastTickAt,
      },
      `Scrounged range brass & spare bench parts — added ${qty} free ${caliber.shortName} rounds to supplies.`,
      "neutral",
      now,
    ),
  };
}

export function pullStroke(state: GameState, now = Date.now()): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const press = getPress(caught.pressIndex);
  const caliber = getCaliber(caught.activeCaliberId);
  const available = caught.supplies[caliber.id] ?? 0;
  if (available <= 0) {
    return {
      ok: false,
      state: appendLog(
        caught,
        `Out of ${caliber.shortName} supplies. Buy components before pulling the handle.`,
        "warning",
        now,
      ),
    };
  }

  const count = Math.min(available, press.batchPerTick);
  const supplies = cloneCounts(caught.supplies);
  const loaded = cloneCounts(caught.loaded);
  supplies[caliber.id] = available - count;
  loaded[caliber.id] = (loaded[caliber.id] ?? 0) + count;

  return {
    ok: true,
    state: {
      ...caught,
      supplies,
      loaded,
      totalLoaded: caught.totalLoaded + count,
      lastTickAt: now,
    },
  };
}

export function setLoading(state: GameState, isLoading: boolean, now = Date.now()): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const caliber = getCaliber(caught.activeCaliberId);
  const press = getPress(caught.pressIndex);
  if (caught.isLoading === isLoading) {
    return { ok: true, state: caught };
  }
  return {
    ok: true,
    state: appendLog(
      { ...caught, isLoading, lastTickAt: now },
      isLoading
        ? `Press running on ${caliber.shortName} at ${press.roundsPerSecond} rds/sec.`
        : "Press stopped.",
      "neutral",
      now,
    ),
  };
}

export function shootRounds(
  state: GameState,
  requestedQty?: number,
  now = Date.now(),
): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const caliber = getCaliber(caught.activeCaliberId);
  const available = caught.loaded[caliber.id] ?? 0;
  if (available <= 0) {
    return {
      ok: false,
      state: appendLog(
        caught,
        `No loaded ${caliber.shortName} in the ammo can. Load some rounds first.`,
        "warning",
        now,
      ),
    };
  }

  const qty = requestedQty == null ? available : Math.min(available, Math.floor(requestedQty));
  if (qty <= 0) {
    return {
      ok: false,
      state: appendLog(caught, "Shoot a positive number of rounds.", "warning", now),
    };
  }

  const multiplier = rangePayoutMultiplier(caught);
  const factoryValue = roundMoney(qty * caliber.factoryPrice * multiplier);
  const netGain = roundMoney(qty * netPerRound(caliber) * multiplier);
  const loaded = cloneCounts(caught.loaded);
  loaded[caliber.id] = available - qty;

  return {
    ok: true,
    state: appendLog(
      {
        ...withCash(caught, caught.cash + factoryValue),
        loaded,
        totalShot: caught.totalShot + qty,
        totalNetSaved: roundMoney(caught.totalNetSaved + netGain),
      },
      `Shot ${fmtInt(qty)} rds of ${caliber.shortName} at the range — collected ${fmtMoney(factoryValue)} in "savings" (${fmtMoney(netGain)} net over components).`,
      "success",
      now,
    ),
  };
}

export function shootAllCalibers(state: GameState, now = Date.now()): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const multiplier = rangePayoutMultiplier(caught);
  let totalRds = 0;
  let totalPayout = 0;
  let totalNet = 0;
  for (const caliber of CALIBERS) {
    const qty = caught.loaded[caliber.id] ?? 0;
    if (qty > 0) {
      totalRds += qty;
      totalPayout += qty * caliber.factoryPrice * multiplier;
      totalNet += qty * netPerRound(caliber) * multiplier;
    }
  }

  if (totalRds === 0) {
    return {
      ok: false,
      state: appendLog(
        caught,
        "All ammo cans are empty. Load some rounds before heading to the range.",
        "warning",
        now,
      ),
    };
  }

  const payoutRounded = roundMoney(totalPayout);
  const netRounded = roundMoney(totalNet);
  const loaded: Record<string, number> = {};
  for (const caliber of CALIBERS) loaded[caliber.id] = 0;

  return {
    ok: true,
    state: appendLog(
      {
        ...withCash(caught, caught.cash + payoutRounded),
        loaded,
        totalShot: caught.totalShot + totalRds,
        totalNetSaved: roundMoney(caught.totalNetSaved + netRounded),
      },
      `Range day! Shot ${fmtInt(totalRds)} total rounds — collected ${fmtMoney(payoutRounded)} (${fmtMoney(netRounded)} net savings).`,
      "success",
      now,
    ),
  };
}

export function selectOrBuyCaliber(
  state: GameState,
  caliberId: string,
  now = Date.now(),
): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const caliber = CALIBERS.find((entry) => entry.id === caliberId);
  if (!caliber) {
    return {
      ok: false,
      state: appendLog(caught, "Unknown caliber.", "warning", now),
    };
  }

  if (caught.ownedCalibers.includes(caliber.id)) {
    if (caught.activeCaliberId === caliber.id) {
      return { ok: true, state: caught };
    }
    return {
      ok: true,
      state: appendLog(
        { ...caught, activeCaliberId: caliber.id, lastTickAt: now },
        `Swapped toolhead to ${caliber.name}.`,
        "neutral",
        now,
      ),
    };
  }

  if (caught.pressIndex < caliber.minPressIndex) {
    return {
      ok: false,
      state: appendLog(
        caught,
        `${caliber.name} conversion requires at least a ${PRESSES[caliber.minPressIndex].shortName}.`,
        "warning",
        now,
      ),
    };
  }

  if (caught.cash + 0.0001 < caliber.dieCost) {
    return {
      ok: false,
      state: appendLog(
        caught,
        `Need ${fmtMoney(caliber.dieCost)} for ${caliber.name} dies & conversion kit (you have ${fmtMoney(caught.cash)}).`,
        "warning",
        now,
      ),
    };
  }

  return {
    ok: true,
    state: appendLog(
      {
        ...withCash(caught, caught.cash - caliber.dieCost),
        ownedCalibers: [...caught.ownedCalibers, caliber.id],
        activeCaliberId: caliber.id,
        lastTickAt: now,
      },
      `Bought ${caliber.name} dies for ${fmtMoney(caliber.dieCost)} and swapped to ${caliber.shortName}.`,
      "success",
      now,
    ),
  };
}

export function buyNextPress(state: GameState, now = Date.now()): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const upcoming = nextPress(caught.pressIndex);
  if (!upcoming) {
    return {
      ok: false,
      state: appendLog(caught, "You already own the Dillon 1050 with Auto-Drive.", "success", now),
    };
  }
  if (caught.cash + 0.0001 < upcoming.cost) {
    return {
      ok: false,
      state: appendLog(
        caught,
        `Need ${fmtMoney(upcoming.cost)} for the ${upcoming.name} (you have ${fmtMoney(caught.cash)}).`,
        "warning",
        now,
      ),
    };
  }

  return {
    ok: true,
    state: appendLog(
      {
        ...withCash(caught, caught.cash - upcoming.cost),
        pressIndex: caught.pressIndex + 1,
        lastTickAt: now,
      },
      `Upgraded bench to ${upcoming.name} (${upcoming.roundsPerSecond} rds/sec)!`,
      "success",
      now,
    ),
  };
}

export function buyAccessory(
  state: GameState,
  query = "",
  now = Date.now(),
): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const accessory = query ? findAccessory(query) : nextAccessory(caught.accessories);
  if (!accessory) {
    return {
      ok: false,
      state: appendLog(
        caught,
        query
          ? `Unknown bench upgrade "${query}". Try tumbler, bulk, or steel.`
          : "Every bench upgrade is already installed.",
        query ? "warning" : "success",
        now,
      ),
    };
  }
  if (caught.accessories[accessory.id]) {
    return {
      ok: false,
      state: appendLog(caught, `${accessory.name} is already on the bench.`, "warning", now),
    };
  }
  if (caught.cash + 0.0001 < accessory.cost) {
    return {
      ok: false,
      state: appendLog(
        caught,
        `Need ${fmtMoney(accessory.cost)} for the ${accessory.name} (you have ${fmtMoney(caught.cash)}).`,
        "warning",
        now,
      ),
    };
  }
  return {
    ok: true,
    state: appendLog(
      {
        ...withCash(caught, caught.cash - accessory.cost),
        accessories: { ...caught.accessories, [accessory.id]: true },
      },
      `Installed ${accessory.name} for ${fmtMoney(accessory.cost)}. ${accessory.note}`,
      "success",
      now,
    ),
  };
}

export function resolveAccessoryQuery(query: string) {
  return findAccessory(query) ?? getAccessory(query as AccessoryId);
}

export function listAccessories() {
  return ACCESSORIES;
}

export function resetBench(now = Date.now()): GameState {
  return appendLog(
    createInitialState(now),
    "New bench started. Single Stage press, 9mm dies, $150.00 cash, 50 starter supplies.",
    "neutral",
    now,
  );
}

export function resolveCaliberQuery(query: string) {
  return findCaliber(query);
}
