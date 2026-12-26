import {
  ACCESSORIES,
  findAccessory,
  getAccessory,
  nextAccessory,
  type AccessoryId,
} from "../data/accessories";
import { CALIBERS, findCaliber, getCaliber, netPerRound } from "../data/calibers";
import { nextPress, PRESSES } from "../data/presses";
import { SCROUNGE_BRASS_QTY } from "../data/constants";
import { fmtDuration, fmtInt, fmtMoney, roundMoney } from "./format";
import { catchUpEmpire } from "./buildings";
import {
  ensureEmpire,
  pullLegacyToActiveBench,
  pushActiveBenchToLegacy,
  sealEmpire,
  sumLoaded,
} from "./empire";
import { getPress } from "../data/presses";
import { appendLog, createInitialState } from "./state";
import type { ActionResult, BenchSlot, GameState, OfflineReport } from "./types";

function cloneCounts(map: Record<string, number>): Record<string, number> {
  return { ...map };
}

function withCash(state: GameState, cash: number): GameState {
  return { ...state, cash: Math.max(0, roundMoney(cash)) };
}

function finish(result: ActionResult): ActionResult {
  return { ...result, state: sealEmpire(result.state) };
}

export function totalLoadedRounds(state: GameState): number {
  const loaded = sumLoaded(state);
  return CALIBERS.reduce((sum, caliber) => sum + (loaded[caliber.id] ?? 0), 0);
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
  const loaded = sumLoaded(state);
  return roundMoney(
    CALIBERS.reduce(
      (sum, caliber) => sum + (loaded[caliber.id] ?? 0) * caliber.factoryPrice * multiplier,
      0,
    ),
  );
}

function catchUpBench(
  bench: BenchSlot,
  now: number,
  pool: Record<string, number>,
): { bench: BenchSlot; roundsLoaded: number; ranOut: boolean; pool: Record<string, number> } {
  const elapsedMs = Math.max(0, now - bench.lastTickAt);
  const press = getPress(bench.pressIndex);
  const caliberId = bench.activeCaliberId;
  const available = pool[caliberId] ?? 0;

  if (!bench.isLoading) {
    if (elapsedMs === 0) return { bench, roundsLoaded: 0, ranOut: false, pool };
    return { bench: { ...bench, lastTickAt: now }, roundsLoaded: 0, ranOut: false, pool };
  }

  if (available <= 0) {
    if (elapsedMs === 0) return { bench, roundsLoaded: 0, ranOut: true, pool };
    return { bench: { ...bench, lastTickAt: now }, roundsLoaded: 0, ranOut: true, pool };
  }

  if (elapsedMs < press.intervalMs) {
    return { bench, roundsLoaded: 0, ranOut: false, pool };
  }

  const ticks = Math.floor(elapsedMs / press.intervalMs);
  const roundsLoaded = Math.min(available, ticks * press.batchPerTick);
  const remaining = available - roundsLoaded;
  const supplies = cloneCounts(pool);
  const loaded = cloneCounts(bench.loaded);
  supplies[caliberId] = remaining;
  loaded[caliberId] = (loaded[caliberId] ?? 0) + roundsLoaded;
  return {
    bench: {
      ...bench,
      supplies,
      loaded,
      lastTickAt: remaining <= 0 ? now : bench.lastTickAt + ticks * press.intervalMs,
    },
    roundsLoaded,
    ranOut: remaining <= 0,
    pool: supplies,
  };
}

export function catchUpLoading(
  state: GameState,
  now = Date.now(),
): { state: GameState; roundsLoaded: number; elapsedMs: number; ranOutOfSupplies: boolean } {
  const pulled = pullLegacyToActiveBench(ensureEmpire(state, now));
  const elapsedMs = Math.max(0, now - pulled.lastTickAt);
  let roundsLoaded = 0;
  let ranOutOfSupplies = false;
  let pool = cloneCounts(pulled.supplies);
  const benches = pulled.benches.map((bench) => {
    const result = catchUpBench(bench, now, pool);
    pool = result.pool;
    roundsLoaded += result.roundsLoaded;
    if (bench.id === pulled.activeBenchId) ranOutOfSupplies = result.ranOut;
    return { ...result.bench, supplies: { ...pool } };
  });
  const empire = catchUpEmpire({ ...pulled, benches, supplies: pool }, now);
  const next = pushActiveBenchToLegacy({
    ...empire.state,
    totalLoaded: pulled.totalLoaded + roundsLoaded,
  });
  return {
    state: sealEmpire(next),
    roundsLoaded,
    elapsedMs,
    ranOutOfSupplies,
  };
}

export function applyOfflineProgress(
  state: GameState,
  now = Date.now(),
): { state: GameState; report: OfflineReport } {
  const result = catchUpLoading(state, now);
  const beforeCash = state.cash;
  return {
    state: result.state,
    report: {
      elapsedMs: result.elapsedMs,
      roundsLoaded: result.roundsLoaded,
      caliberId: state.activeCaliberId,
      wasLoading: state.isLoading,
      ranOutOfSupplies: result.ranOutOfSupplies,
      factoryCash: Math.max(0, roundMoney(result.state.cash - beforeCash)),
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

export function buySupplies(
  state: GameState,
  qty: number,
  now = Date.now(),
  caliberId = state.activeCaliberId,
): ActionResult {
  const caught = catchUpLoading(state, now).state;
  if (!Number.isFinite(qty) || qty <= 0) {
    return finish({
      ok: false,
      state: appendLog(caught, "Buy a positive number of rounds, or use buy max.", "warning", now),
    });
  }

  const caliber = getCaliber(caliberId);
  const count = Math.floor(qty);
  const unitCost = supplyUnitCost(caught, caliber.reloadCost);
  const cost = roundMoney(count * unitCost);
  if (caught.cash + 0.0001 < cost) {
    return finish({
      ok: false,
      state: appendLog(
        caught,
        `Need ${fmtMoney(cost)} for ${fmtInt(count)} rds of ${caliber.shortName} supplies (you have ${fmtMoney(caught.cash)}).`,
        "warning",
        now,
      ),
    });
  }

  const supplies = cloneCounts(caught.supplies);
  supplies[caliber.id] = (supplies[caliber.id] ?? 0) + count;
  return finish({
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
  });
}

export function buyMaxSupplies(state: GameState, now = Date.now()): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const caliber = getCaliber(caught.activeCaliberId);
  const maxQty = Math.floor((caught.cash + 0.0001) / supplyUnitCost(caught, caliber.reloadCost));
  if (maxQty <= 0) {
    return finish({
      ok: false,
      state: appendLog(
        caught,
        `Not enough cash for ${caliber.shortName} supplies. Shoot loaded ammo or pick up range brass.`,
        "warning",
        now,
      ),
    });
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
  return finish({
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
  });
}

export function pullStroke(state: GameState, now = Date.now()): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const press = getPress(caught.pressIndex);
  const caliber = getCaliber(caught.activeCaliberId);
  const available = caught.supplies[caliber.id] ?? 0;
  if (available <= 0) {
    return finish({
      ok: false,
      state: appendLog(
        caught,
        `Out of ${caliber.shortName} supplies. Buy components before pulling the handle.`,
        "warning",
        now,
      ),
    });
  }

  const count = Math.min(available, press.batchPerTick);
  const supplies = cloneCounts(caught.supplies);
  const loaded = cloneCounts(caught.loaded);
  supplies[caliber.id] = available - count;
  loaded[caliber.id] = (loaded[caliber.id] ?? 0) + count;

  return finish({
    ok: true,
    state: {
      ...caught,
      supplies,
      loaded,
      totalLoaded: caught.totalLoaded + count,
      lastTickAt: now,
    },
  });
}

export function setLoading(state: GameState, isLoading: boolean, now = Date.now()): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const caliber = getCaliber(caught.activeCaliberId);
  const press = getPress(caught.pressIndex);
  if (caught.isLoading === isLoading) {
    return finish({ ok: true, state: caught });
  }
  return finish({
    ok: true,
    state: appendLog(
      { ...caught, isLoading, lastTickAt: now },
      isLoading
        ? `Press running on ${caliber.shortName} at ${press.roundsPerSecond} rds/sec.`
        : "Press stopped.",
      "neutral",
      now,
    ),
  });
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
    return finish({
      ok: false,
      state: appendLog(
        caught,
        `No loaded ${caliber.shortName} in the ammo can. Load some rounds first.`,
        "warning",
        now,
      ),
    });
  }

  const qty = requestedQty == null ? available : Math.min(available, Math.floor(requestedQty));
  if (qty <= 0) {
    return finish({
      ok: false,
      state: appendLog(caught, "Shoot a positive number of rounds.", "warning", now),
    });
  }

  const multiplier = rangePayoutMultiplier(caught);
  const factoryValue = roundMoney(qty * caliber.factoryPrice * multiplier);
  const netGain = roundMoney(qty * netPerRound(caliber) * multiplier);
  const loaded = cloneCounts(caught.loaded);
  loaded[caliber.id] = available - qty;

  return finish({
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
  });
}

export function shootBenchAmmo(state: GameState, benchId: number, now = Date.now()): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const bench = caught.benches.find((entry) => entry.id === benchId);
  if (!bench) {
    return finish({
      ok: false,
      state: appendLog(caught, "That bench is not in the room.", "warning", now),
    });
  }
  const caliber = getCaliber(bench.activeCaliberId);
  const available = bench.loaded[caliber.id] ?? 0;
  if (available <= 0) {
    return finish({
      ok: false,
      state: appendLog(
        caught,
        `No loaded ${caliber.shortName} on Bench ${benchId + 1}.`,
        "warning",
        now,
      ),
    });
  }
  const multiplier = rangePayoutMultiplier(caught);
  const factoryValue = roundMoney(available * caliber.factoryPrice * multiplier);
  const netGain = roundMoney(available * netPerRound(caliber) * multiplier);
  const benches = caught.benches.map((entry) =>
    entry.id === benchId
      ? { ...entry, loaded: { ...entry.loaded, [caliber.id]: 0 } }
      : entry,
  );
  return finish({
    ok: true,
    state: appendLog(
      {
        ...withCash(caught, caught.cash + factoryValue),
        benches,
        loaded: benchId === caught.activeBenchId ? { ...caught.loaded, [caliber.id]: 0 } : caught.loaded,
        totalShot: caught.totalShot + available,
        totalNetSaved: roundMoney(caught.totalNetSaved + netGain),
      },
      `Shot ${fmtInt(available)} rds of ${caliber.shortName} from Bench ${benchId + 1} — collected ${fmtMoney(factoryValue)}.`,
      "success",
      now,
    ),
  });
}

export function setBenchCaliber(
  state: GameState,
  benchId: number,
  caliberId: string,
  now = Date.now(),
): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const bench = caught.benches.find((entry) => entry.id === benchId);
  const caliber = CALIBERS.find((entry) => entry.id === caliberId);
  if (!bench || !caliber) {
    return finish({
      ok: false,
      state: appendLog(caught, "That bench or caliber is unavailable.", "warning", now),
    });
  }
  if (!caught.ownedCalibers.includes(caliber.id)) {
    return finish({
      ok: false,
      state: appendLog(caught, `Unlock ${caliber.shortName} dies before swapping this bench.`, "warning", now),
    });
  }
  if (bench.pressIndex < caliber.minPressIndex) {
    return finish({
      ok: false,
      state: appendLog(
        caught,
        `${caliber.name} needs at least a ${PRESSES[caliber.minPressIndex].shortName} on this bench.`,
        "warning",
        now,
      ),
    });
  }
  const benches = caught.benches.map((entry) =>
    entry.id === benchId ? { ...entry, activeCaliberId: caliber.id, lastTickAt: now } : entry,
  );
  return finish({
    ok: true,
    state: appendLog(
      {
        ...caught,
        benches,
        activeCaliberId: benchId === caught.activeBenchId ? caliber.id : caught.activeCaliberId,
      },
      `Bench ${benchId + 1} swapped to ${caliber.shortName}.`,
      "neutral",
      now,
    ),
  });
}

export function shootAllCalibers(state: GameState, now = Date.now()): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const multiplier = rangePayoutMultiplier(caught);
  let totalRds = 0;
  let totalPayout = 0;
  let totalNet = 0;
  const benches = caught.benches.map((bench) => {
    const loaded = { ...bench.loaded };
    for (const caliber of CALIBERS) {
      const qty = loaded[caliber.id] ?? 0;
      if (qty > 0) {
        totalRds += qty;
        totalPayout += qty * caliber.factoryPrice * multiplier;
        totalNet += qty * netPerRound(caliber) * multiplier;
        loaded[caliber.id] = 0;
      }
    }
    return { ...bench, loaded };
  });

  if (totalRds === 0) {
    return finish({
      ok: false,
      state: appendLog(
        caught,
        "All ammo cans are empty. Load some rounds before heading to the range.",
        "warning",
        now,
      ),
    });
  }

  const payoutRounded = roundMoney(totalPayout);
  const netRounded = roundMoney(totalNet);
  const loaded: Record<string, number> = {};
  for (const caliber of CALIBERS) loaded[caliber.id] = 0;

  return finish({
    ok: true,
    state: appendLog(
      {
        ...withCash(caught, caught.cash + payoutRounded),
        benches,
        loaded,
        totalShot: caught.totalShot + totalRds,
        totalNetSaved: roundMoney(caught.totalNetSaved + netRounded),
      },
      `Range day! Shot ${fmtInt(totalRds)} total rounds — collected ${fmtMoney(payoutRounded)} (${fmtMoney(netRounded)} net savings).`,
      "success",
      now,
    ),
  });
}

export function selectOrBuyCaliber(
  state: GameState,
  caliberId: string,
  now = Date.now(),
): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const caliber = CALIBERS.find((entry) => entry.id === caliberId);
  if (!caliber) {
    return finish({
      ok: false,
      state: appendLog(caught, "Unknown caliber.", "warning", now),
    });
  }

  if (caught.ownedCalibers.includes(caliber.id)) {
    if (caught.activeCaliberId === caliber.id) {
      return finish({ ok: true, state: caught });
    }
    return finish({
      ok: true,
      state: appendLog(
        { ...caught, activeCaliberId: caliber.id, lastTickAt: now },
        `Swapped toolhead to ${caliber.name}.`,
        "neutral",
        now,
      ),
    });
  }

  if (caught.pressIndex < caliber.minPressIndex) {
    return finish({
      ok: false,
      state: appendLog(
        caught,
        `${caliber.name} conversion requires at least a ${PRESSES[caliber.minPressIndex].shortName}.`,
        "warning",
        now,
      ),
    });
  }

  if (caught.cash + 0.0001 < caliber.dieCost) {
    return finish({
      ok: false,
      state: appendLog(
        caught,
        `Need ${fmtMoney(caliber.dieCost)} for ${caliber.name} dies & conversion kit (you have ${fmtMoney(caught.cash)}).`,
        "warning",
        now,
      ),
    });
  }

  return finish({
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
  });
}

export function buyNextPress(state: GameState, now = Date.now()): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const upcoming = nextPress(caught.pressIndex);
  if (!upcoming) {
    return finish({
      ok: false,
      state: appendLog(caught, "This bench already runs the Camdex Evolution.", "success", now),
    });
  }
  if (caught.cash + 0.0001 < upcoming.cost) {
    return finish({
      ok: false,
      state: appendLog(
        caught,
        `Need ${fmtMoney(upcoming.cost)} for the ${upcoming.name} (you have ${fmtMoney(caught.cash)}).`,
        "warning",
        now,
      ),
    });
  }

  return finish({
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
  });
}

export function buyAccessory(
  state: GameState,
  query = "",
  now = Date.now(),
): ActionResult {
  const caught = catchUpLoading(state, now).state;
  const accessory = query ? findAccessory(query) : nextAccessory(caught.accessories);
  if (!accessory) {
    return finish({
      ok: false,
      state: appendLog(
        caught,
        query
          ? `Unknown bench upgrade "${query}". Try tumbler, bulk, or steel.`
          : "Every bench upgrade is already installed.",
        query ? "warning" : "success",
        now,
      ),
    });
  }
  if (caught.accessories[accessory.id]) {
    return finish({
      ok: false,
      state: appendLog(caught, `${accessory.name} is already on the bench.`, "warning", now),
    });
  }
  if (caught.cash + 0.0001 < accessory.cost) {
    return finish({
      ok: false,
      state: appendLog(
        caught,
        `Need ${fmtMoney(accessory.cost)} for the ${accessory.name} (you have ${fmtMoney(caught.cash)}).`,
        "warning",
        now,
      ),
    });
  }
  return finish({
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
  });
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
