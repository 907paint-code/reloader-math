import { FACTORY_TIERS } from "../data/buildings";
import { STARTER_CALIBER_ID, emptyCaliberMap } from "../data/calibers";
import type { BenchSlot, BuildingFlags, FactoryLineState, GameState } from "./types";

export function emptyBuildings(): BuildingFlags {
  return {
    reloadingRoom: false,
    property1: false,
    armsFactory: false,
    govContract: false,
    property2: false,
    refinery: false,
    nukeFacility: false,
  };
}

export function createBenchSlot(
  id: number,
  now: number,
  seed?: Partial<BenchSlot>,
): BenchSlot {
  return {
    id,
    pressIndex: seed?.pressIndex ?? 0,
    activeCaliberId: seed?.activeCaliberId ?? STARTER_CALIBER_ID,
    supplies: seed?.supplies ? { ...seed.supplies } : emptyCaliberMap(id === 0 ? 50 : 0),
    loaded: seed?.loaded ? { ...seed.loaded } : emptyCaliberMap(0),
    isLoading: Boolean(seed?.isLoading),
    lastTickAt: seed?.lastTickAt ?? now,
  };
}

export function createFactoryLines(now: number): FactoryLineState[] {
  return FACTORY_TIERS.map((tier, index) => ({
    tierId: tier.id,
    unlocked: index === 0,
    running: false,
    produced: 0,
    lastTickAt: now,
  }));
}

export function benchFromLegacy(state: GameState, id = 0): BenchSlot {
  return {
    id,
    pressIndex: state.pressIndex,
    activeCaliberId: state.activeCaliberId,
    supplies: { ...state.supplies },
    loaded: { ...state.loaded },
    isLoading: state.isLoading,
    lastTickAt: state.lastTickAt,
  };
}

export function ensureEmpire(state: GameState, now = Date.now()): GameState {
  const benches =
    Array.isArray(state.benches) && state.benches.length > 0
      ? state.benches.map((bench, index) => ({
          ...bench,
          id: typeof bench.id === "number" ? bench.id : index,
          supplies: { ...bench.supplies },
          loaded: { ...bench.loaded },
        }))
      : [benchFromLegacy(state)];
  const activeBenchId = benches.some((bench) => bench.id === state.activeBenchId)
    ? state.activeBenchId
    : benches[0].id;
  return {
    ...state,
    benches,
    activeBenchId,
    buildings: state.buildings ?? emptyBuildings(),
    factoryLines:
      Array.isArray(state.factoryLines) && state.factoryLines.length > 0
        ? state.factoryLines
        : createFactoryLines(now),
    fuelRods: state.fuelRods ?? 0,
    deterrentUnits: state.deterrentUnits ?? 0,
    refineryRunning: Boolean(state.refineryRunning),
    refineryLastTickAt: state.refineryLastTickAt ?? now,
    nukeRunning: Boolean(state.nukeRunning),
    nukeLastTickAt: state.nukeLastTickAt ?? now,
    contractLastPayoutAt: state.contractLastPayoutAt ?? now,
  };
}

export function syncSharedSupplies(state: GameState, supplies = state.supplies): GameState {
  const pool = { ...supplies };
  return {
    ...state,
    supplies: pool,
    suppliesShared: true,
    benches: (state.benches ?? []).map((bench) => ({ ...bench, supplies: { ...pool } })),
  };
}

export function pullLegacyToActiveBench(state: GameState): GameState {
  const next = ensureEmpire(state);
  const pulled = {
    ...next,
    benches: next.benches.map((bench) =>
      bench.id === next.activeBenchId
        ? {
            ...benchFromLegacy(next, bench.id),
            supplies: { ...next.supplies },
          }
        : bench,
    ),
  };
  return syncSharedSupplies(pulled, next.supplies);
}

export function pushActiveBenchToLegacy(state: GameState): GameState {
  const next = syncSharedSupplies(ensureEmpire(state));
  const active = next.benches.find((bench) => bench.id === next.activeBenchId) ?? next.benches[0];
  return {
    ...next,
    pressIndex: active.pressIndex,
    activeCaliberId: active.activeCaliberId,
    supplies: { ...next.supplies },
    loaded: { ...active.loaded },
    isLoading: active.isLoading,
    lastTickAt: active.lastTickAt,
  };
}

export function sealEmpire(state: GameState): GameState {
  return pushActiveBenchToLegacy(pullLegacyToActiveBench(state));
}

export function bestPressIndex(state: GameState): number {
  const benches = state.benches?.length ? state.benches : [benchFromLegacy(state)];
  return benches.reduce((best, bench) => Math.max(best, bench.pressIndex), state.pressIndex);
}

export function empireNeedsTick(state: GameState): boolean {
  if (state.isLoading) return true;
  if (state.benches?.some((bench) => bench.isLoading)) return true;
  if (state.factoryLines?.some((line) => line.running)) return true;
  if (state.buildings?.govContract) return true;
  if (state.refineryRunning || state.nukeRunning) return true;
  return false;
}

export function sumLoaded(state: GameState): Record<string, number> {
  const totals = emptyCaliberMap(0);
  const benches = state.benches?.length ? state.benches : [benchFromLegacy(state)];
  for (const bench of benches) {
    for (const [id, count] of Object.entries(bench.loaded)) {
      totals[id] = (totals[id] ?? 0) + count;
    }
  }
  return totals;
}
