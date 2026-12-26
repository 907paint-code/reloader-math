import {
  BUILDINGS,
  CONTRACT_INTERVAL_MS,
  CONTRACT_PAYOUT,
  EXTRA_BENCH_COST,
  FACTORY_TIERS,
  MAX_BENCHES,
  NUKE_INTERVAL_MS,
  NUKE_PAYOUT,
  REFINERY_INTERVAL_MS,
  REFINERY_ROD_VALUE,
  getBuilding,
  getFactoryTier,
  type BuildingId,
} from "../data/buildings";
import { CALIBERS, emptyCaliberMap, netPerRound } from "../data/calibers";
import { fmtMoney, roundMoney } from "./format";
import {
  createBenchSlot,
  ensureEmpire,
  pullLegacyToActiveBench,
  pushActiveBenchToLegacy,
  sealEmpire,
} from "./empire";
import { appendLog } from "./state";
import type { ActionResult, GameState } from "./types";

export interface ContractTick {
  months: number;
  stipend: number;
  ammoPayout: number;
  roundsShot: number;
}

export function contractProgress(state: GameState, now = Date.now()): {
  elapsedMs: number;
  remainingMs: number;
  ratio: number;
} {
  const elapsedMs = Math.max(0, now - (state.contractLastPayoutAt ?? now));
  const clamped = Math.min(CONTRACT_INTERVAL_MS, elapsedMs);
  return {
    elapsedMs: clamped,
    remainingMs: Math.max(0, CONTRACT_INTERVAL_MS - clamped),
    ratio: clamped / CONTRACT_INTERVAL_MS,
  };
}

function shootLoadedForContract(state: GameState): {
  state: GameState;
  roundsShot: number;
  ammoPayout: number;
} {
  const multiplier = state.accessories.steelRack ? 1.1 : 1;
  let roundsShot = 0;
  let ammoPayout = 0;
  let netGain = 0;
  const benches = state.benches.map((bench) => {
    const loaded = { ...bench.loaded };
    for (const caliber of CALIBERS) {
      const qty = loaded[caliber.id] ?? 0;
      if (qty <= 0) continue;
      roundsShot += qty;
      ammoPayout += qty * caliber.factoryPrice * multiplier;
      netGain += qty * netPerRound(caliber) * multiplier;
      loaded[caliber.id] = 0;
    }
    return { ...bench, loaded };
  });
  if (roundsShot <= 0) {
    return { state, roundsShot: 0, ammoPayout: 0 };
  }
  const clearedLoaded = emptyCaliberMap(0);
  return {
    state: {
      ...state,
      benches,
      loaded: clearedLoaded,
      totalShot: state.totalShot + roundsShot,
      totalNetSaved: roundMoney(state.totalNetSaved + netGain),
    },
    roundsShot,
    ammoPayout: roundMoney(ammoPayout),
  };
}

function withCash(state: GameState, cash: number): GameState {
  return { ...state, cash: Math.max(0, roundMoney(cash)) };
}

export function buildingOwned(state: GameState, id: BuildingId): boolean {
  if (id === "garage") return true;
  return Boolean(state.buildings?.[id]);
}

export function canUnlockBuilding(state: GameState, id: BuildingId): boolean {
  const building = getBuilding(id);
  if (buildingOwned(state, id)) return false;
  if (building.requires && !buildingOwned(state, building.requires)) return false;
  return true;
}

export function unlockBuilding(state: GameState, id: BuildingId, now = Date.now()): ActionResult {
  const current = sealEmpire(state);
  const building = getBuilding(id);
  if (id === "garage" || buildingOwned(current, id)) {
    return {
      ok: false,
      state: appendLog(current, `${building.name} is already owned.`, "warning", now),
    };
  }
  if (building.requires && !buildingOwned(current, building.requires)) {
    return {
      ok: false,
      state: appendLog(
        current,
        `${building.name} needs ${getBuilding(building.requires).name} first.`,
        "warning",
        now,
      ),
    };
  }
  if (current.cash + 0.0001 < building.cost) {
    return {
      ok: false,
      state: appendLog(
        current,
        `Need ${fmtMoney(building.cost)} for ${building.name} (you have ${fmtMoney(current.cash)}).`,
        "warning",
        now,
      ),
    };
  }

  const buildings = { ...current.buildings, [id]: true };
  let next: GameState = {
    ...withCash(current, current.cash - building.cost),
    buildings,
  };
  if (id === "armsFactory") {
    next = {
      ...next,
      factoryLines: next.factoryLines.map((line, index) =>
        index === 0 ? { ...line, unlocked: true, lastTickAt: now } : line,
      ),
    };
  }
  if (id === "govContract") {
    next = { ...next, contractLastPayoutAt: now };
  }
  if (id === "refinery") {
    next = { ...next, refineryLastTickAt: now };
  }
  if (id === "nukeFacility") {
    next = { ...next, nukeLastTickAt: now };
  }
  return {
    ok: true,
    state: appendLog(next, `Built ${building.name} for ${fmtMoney(building.cost)}. ${building.note}`, "success", now),
  };
}

export function buyExtraBench(state: GameState, now = Date.now()): ActionResult {
  const current = sealEmpire(state);
  if (!current.buildings.reloadingRoom) {
    return {
      ok: false,
      state: appendLog(current, "Build the Reloading Room before adding more benches.", "warning", now),
    };
  }
  if (current.benches.length >= MAX_BENCHES) {
    return {
      ok: false,
      state: appendLog(current, `The Reloading Room already holds ${MAX_BENCHES} benches.`, "warning", now),
    };
  }
  if (current.cash + 0.0001 < EXTRA_BENCH_COST) {
    return {
      ok: false,
      state: appendLog(
        current,
        `Need ${fmtMoney(EXTRA_BENCH_COST)} for another bench (you have ${fmtMoney(current.cash)}).`,
        "warning",
        now,
      ),
    };
  }
  const bench = createBenchSlot(current.benches.length, now, {
    supplies: emptyCaliberMap(0),
    loaded: emptyCaliberMap(0),
  });
  return {
    ok: true,
    state: appendLog(
      {
        ...withCash(current, current.cash - EXTRA_BENCH_COST),
        benches: [...current.benches, bench],
      },
      `Added Bench ${bench.id + 1} for ${fmtMoney(EXTRA_BENCH_COST)}. It starts with a Single Stage press.`,
      "success",
      now,
    ),
  };
}

export function focusBench(state: GameState, benchId: number, now = Date.now()): ActionResult {
  const current = pushActiveBenchToLegacy(pullLegacyToActiveBench(state));
  const bench = current.benches.find((entry) => entry.id === benchId);
  if (!bench) {
    return {
      ok: false,
      state: appendLog(current, "That bench is not in the room.", "warning", now),
    };
  }
  if (current.activeBenchId === benchId) {
    return { ok: true, state: current };
  }
  return {
    ok: true,
    state: appendLog(
      pushActiveBenchToLegacy({ ...current, activeBenchId: benchId }),
      `Focused Bench ${benchId + 1}.`,
      "neutral",
      now,
    ),
  };
}

export function setBenchLoading(
  state: GameState,
  benchId: number,
  isLoading: boolean,
  now = Date.now(),
): ActionResult {
  const current = sealEmpire(state);
  const bench = current.benches.find((entry) => entry.id === benchId);
  if (!bench) {
    return { ok: false, state: appendLog(current, "That bench is not in the room.", "warning", now) };
  }
  const benches = current.benches.map((entry) =>
    entry.id === benchId ? { ...entry, isLoading, lastTickAt: now } : entry,
  );
  return {
    ok: true,
    state: pushActiveBenchToLegacy({ ...current, benches }),
  };
}

export function unlockFactoryTier(state: GameState, tierId: string, now = Date.now()): ActionResult {
  const current = sealEmpire(state);
  if (!current.buildings.armsFactory) {
    return {
      ok: false,
      state: appendLog(current, "Build the Arms Factory before unlocking product tiers.", "warning", now),
    };
  }
  const tier = getFactoryTier(tierId);
  const line = current.factoryLines.find((entry) => entry.tierId === tierId);
  if (!tier || !line) {
    return { ok: false, state: appendLog(current, "Unknown factory tier.", "warning", now) };
  }
  if (line.unlocked) {
    return { ok: false, state: appendLog(current, `${tier.name} is already unlocked.`, "warning", now) };
  }
  const index = FACTORY_TIERS.findIndex((entry) => entry.id === tierId);
  const previous = FACTORY_TIERS[index - 1];
  if (previous && !current.factoryLines.find((entry) => entry.tierId === previous.id)?.unlocked) {
    return {
      ok: false,
      state: appendLog(current, `Unlock ${previous.name} before ${tier.name}.`, "warning", now),
    };
  }
  if (current.cash + 0.0001 < tier.unlockCost) {
    return {
      ok: false,
      state: appendLog(
        current,
        `Need ${fmtMoney(tier.unlockCost)} to unlock ${tier.name} (you have ${fmtMoney(current.cash)}).`,
        "warning",
        now,
      ),
    };
  }
  return {
    ok: true,
    state: appendLog(
      {
        ...withCash(current, current.cash - tier.unlockCost),
        factoryLines: current.factoryLines.map((entry) =>
          entry.tierId === tierId ? { ...entry, unlocked: true, lastTickAt: now } : entry,
        ),
      },
      `Unlocked ${tier.name} for ${fmtMoney(tier.unlockCost)}. ${tier.note}`,
      "success",
      now,
    ),
  };
}

export function setFactoryRunning(
  state: GameState,
  tierId: string,
  running: boolean,
  now = Date.now(),
): ActionResult {
  const current = sealEmpire(state);
  if (!current.buildings.armsFactory) {
    return {
      ok: false,
      state: appendLog(current, "Build the Arms Factory first.", "warning", now),
    };
  }
  const line = current.factoryLines.find((entry) => entry.tierId === tierId);
  const tier = getFactoryTier(tierId);
  if (!line || !tier || !line.unlocked) {
    return { ok: false, state: appendLog(current, "That factory tier is locked.", "warning", now) };
  }
  return {
    ok: true,
    state: appendLog(
      {
        ...current,
        factoryLines: current.factoryLines.map((entry) =>
          entry.tierId === tierId ? { ...entry, running, lastTickAt: now } : entry,
        ),
      },
      running ? `${tier.name} line running.` : `${tier.name} line stopped.`,
      "neutral",
      now,
    ),
  };
}

export function setRefineryRunning(state: GameState, running: boolean, now = Date.now()): ActionResult {
  const current = sealEmpire(state);
  if (!current.buildings.refinery) {
    return { ok: false, state: appendLog(current, "Build the Uranium Refinery first.", "warning", now) };
  }
  return {
    ok: true,
    state: appendLog(
      { ...current, refineryRunning: running, refineryLastTickAt: now },
      running ? "Refinery running. Fuel rods ship for cash." : "Refinery stopped.",
      "neutral",
      now,
    ),
  };
}

export function setNukeRunning(state: GameState, running: boolean, now = Date.now()): ActionResult {
  const current = sealEmpire(state);
  if (!current.buildings.nukeFacility) {
    return {
      ok: false,
      state: appendLog(current, "Build the Nuke Production Facility first.", "warning", now),
    };
  }
  return {
    ok: true,
    state: appendLog(
      { ...current, nukeRunning: running, nukeLastTickAt: now },
      running ? "Deterrent line running. Fuel rods are consumed for payouts." : "Deterrent line stopped.",
      "neutral",
      now,
    ),
  };
}

export function catchUpEmpire(
  state: GameState,
  now = Date.now(),
): { state: GameState; factoryCash: number; contractCash: number; contractTick: ContractTick | null } {
  let next = ensureEmpire(state, now);
  let factoryCash = 0;
  let contractCash = 0;
  let contractTick: ContractTick | null = null;

  if (next.buildings.armsFactory) {
    next = {
      ...next,
      factoryLines: next.factoryLines.map((line) => {
        const tier = getFactoryTier(line.tierId);
        if (!tier || !line.unlocked || !line.running) {
          return line.running ? line : { ...line, lastTickAt: now };
        }
        const elapsed = Math.max(0, now - line.lastTickAt);
        if (elapsed < tier.intervalMs) return line;
        const ticks = Math.floor(elapsed / tier.intervalMs);
        const payout = roundMoney(ticks * tier.payout);
        factoryCash = roundMoney(factoryCash + payout);
        return {
          ...line,
          produced: line.produced + ticks,
          lastTickAt: line.lastTickAt + ticks * tier.intervalMs,
        };
      }),
    };
  }

  if (next.buildings.govContract) {
    const elapsed = Math.max(0, now - next.contractLastPayoutAt);
    if (elapsed >= CONTRACT_INTERVAL_MS) {
      const months = Math.floor(elapsed / CONTRACT_INTERVAL_MS);
      const stipend = roundMoney(months * CONTRACT_PAYOUT);
      const shot = shootLoadedForContract(next);
      next = shot.state;
      contractCash = roundMoney(stipend + shot.ammoPayout);
      contractTick = {
        months,
        stipend,
        ammoPayout: shot.ammoPayout,
        roundsShot: shot.roundsShot,
      };
      next = {
        ...next,
        contractLastPayoutAt: next.contractLastPayoutAt + months * CONTRACT_INTERVAL_MS,
      };
      next = appendLog(
        next,
        `Army Contract month closed — paid ${fmtMoney(stipend)} stipend and shot ${shot.roundsShot} rds for ${fmtMoney(shot.ammoPayout)}.`,
        "success",
        now,
      );
    }
  }

  if (next.buildings.refinery && next.refineryRunning) {
    const elapsed = Math.max(0, now - next.refineryLastTickAt);
    if (elapsed >= REFINERY_INTERVAL_MS) {
      const ticks = Math.floor(elapsed / REFINERY_INTERVAL_MS);
      const payout = roundMoney(ticks * REFINERY_ROD_VALUE);
      factoryCash = roundMoney(factoryCash + payout);
      next = {
        ...next,
        fuelRods: next.fuelRods + ticks,
        refineryLastTickAt: next.refineryLastTickAt + ticks * REFINERY_INTERVAL_MS,
      };
    }
  } else if (next.buildings.refinery && !next.refineryRunning) {
    next = { ...next, refineryLastTickAt: now };
  }

  if (next.buildings.nukeFacility && next.nukeRunning) {
    const elapsed = Math.max(0, now - next.nukeLastTickAt);
    if (elapsed >= NUKE_INTERVAL_MS) {
      const ticks = Math.min(next.fuelRods, Math.floor(elapsed / NUKE_INTERVAL_MS));
      if (ticks > 0) {
        const payout = roundMoney(ticks * NUKE_PAYOUT);
        factoryCash = roundMoney(factoryCash + payout);
        next = {
          ...next,
          fuelRods: next.fuelRods - ticks,
          deterrentUnits: next.deterrentUnits + ticks,
          nukeLastTickAt: next.nukeLastTickAt + ticks * NUKE_INTERVAL_MS,
        };
      } else {
        next = { ...next, nukeLastTickAt: now };
      }
    }
  } else if (next.buildings.nukeFacility && !next.nukeRunning) {
    next = { ...next, nukeLastTickAt: now };
  }

  if (factoryCash > 0 || contractCash > 0) {
    next = withCash(next, next.cash + factoryCash + contractCash);
  }

  return { state: next, factoryCash, contractCash, contractTick };
}

export function listBuildings() {
  return BUILDINGS;
}

export function resolveBuildingQuery(query: string): BuildingId | null {
  const needle = query.trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
  const aliases: Record<string, BuildingId> = {
    garage: "garage",
    room: "reloadingRoom",
    reloadingroom: "reloadingRoom",
    reloading: "reloadingRoom",
    property: "property1",
    property1: "property1",
    site: "property1",
    factory: "armsFactory",
    arms: "armsFactory",
    armsfactory: "armsFactory",
    contract: "govContract",
    gov: "govContract",
    govcontract: "govContract",
    army: "govContract",
    armycontract: "govContract",
    property2: "property2",
    site2: "property2",
    refinery: "refinery",
    uranium: "refinery",
    nuke: "nukeFacility",
    nukefacility: "nukeFacility",
    facility: "nukeFacility",
  };
  return aliases[needle] ?? null;
}
