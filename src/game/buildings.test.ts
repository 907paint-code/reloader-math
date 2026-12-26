import { describe, expect, it } from "vitest";
import { getPress } from "../data/presses";
import {
  buyExtraBench,
  catchUpEmpire,
  focusBench,
  setFactoryRunning,
  unlockBuilding,
  unlockFactoryTier,
} from "./buildings";
import { buyNextPress, catchUpLoading, setLoading } from "./engine";
import { createInitialState, sanitizeState } from "./state";

function rich(cash: number) {
  return { ...createInitialState(0), cash };
}

describe("building progression", () => {
  it("gates the reloading room, extra benches, and later sites in order", () => {
    let state = rich(20_000);
    expect(unlockBuilding(state, "property1", 0).ok).toBe(false);
    state = unlockBuilding(state, "reloadingRoom", 0).state;
    expect(state.buildings.reloadingRoom).toBe(true);
    expect(state.cash).toBe(8000);

    state = buyExtraBench(state, 0).state;
    expect(state.benches).toHaveLength(2);
    expect(unlockBuilding(state, "armsFactory", 0).ok).toBe(false);

    state = { ...state, cash: 80_000 };
    state = unlockBuilding(state, "property1", 0).state;
    expect(state.buildings.property1).toBe(true);
    state = { ...state, cash: 200_000 };
    state = unlockBuilding(state, "armsFactory", 0).state;
    expect(state.buildings.armsFactory).toBe(true);
    expect(unlockBuilding(state, "govContract", 0).ok).toBe(false);
  });

  it("runs two benches independently and catches both up", () => {
    let state = unlockBuilding(rich(20_000), "reloadingRoom", 0).state;
    state = buyExtraBench(state, 0).state;
    state = setLoading(state, true, 0).state;
    state = focusBench(state, 1, 0).state;
    state = {
      ...state,
      supplies: { ...state.supplies, "9mm": 20 },
    };
    state = setLoading(state, true, 0).state;
    const after = catchUpLoading(state, 2400);
    expect(after.state.benches[0].loaded["9mm"]).toBe(2);
    expect(after.state.benches[1].loaded["9mm"]).toBe(2);
    expect(after.roundsLoaded).toBe(4);
    expect(after.state.supplies["9mm"]).toBe(16);
    expect(after.state.benches[0].supplies["9mm"]).toBe(16);
    expect(after.state.benches[1].supplies["9mm"]).toBe(16);
  });

  it("merges per-bench supplies into one shared caliber pool", () => {
    const restored = sanitizeState(
      {
        ...createInitialState(0),
        supplies: { ...createInitialState(0).supplies, "9mm": 10 },
        suppliesShared: false,
        benches: [
          {
            id: 0,
            pressIndex: 0,
            activeCaliberId: "9mm",
            supplies: { ...createInitialState(0).supplies, "9mm": 10 },
            loaded: createInitialState(0).loaded,
            isLoading: false,
            lastTickAt: 0,
          },
          {
            id: 1,
            pressIndex: 0,
            activeCaliberId: "9mm",
            supplies: { ...createInitialState(0).supplies, "9mm": 15 },
            loaded: createInitialState(0).loaded,
            isLoading: false,
            lastTickAt: 0,
          },
        ],
      },
      0,
    );
    expect(restored?.supplies["9mm"]).toBe(25);
    expect(restored?.benches[0].supplies["9mm"]).toBe(25);
    expect(restored?.benches[1].supplies["9mm"]).toBe(25);
    expect(restored?.suppliesShared).toBe(true);

    const again = sanitizeState(JSON.parse(JSON.stringify(restored)), 0);
    expect(again?.supplies["9mm"]).toBe(25);
  });

  it("adds Camdex machines above the Dillon Auto-Drive rate", () => {
    expect(getPress(5).id).toBe("camdex7");
    expect(getPress(5).roundsPerSecond).toBeGreaterThan(getPress(4).roundsPerSecond);
    expect(getPress(6).roundsPerSecond).toBeGreaterThan(getPress(5).roundsPerSecond);

    let state = { ...createInitialState(0), cash: 40_000, pressIndex: 4 };
    state = buyNextPress(state, 0).state;
    expect(state.pressIndex).toBe(5);
    state = setLoading(state, true, 0).state;
    state = { ...state, supplies: { ...state.supplies, "9mm": 200 } };
    const after = catchUpLoading(state, 1000);
    expect(after.roundsLoaded).toBe(72);
  });

  it("settles Army Contract months by paying and shooting loaded ammo", () => {
    let state = rich(2_000_000);
    state = unlockBuilding(state, "reloadingRoom", 0).state;
    state = unlockBuilding(state, "property1", 0).state;
    state = unlockBuilding(state, "armsFactory", 0).state;
    state = unlockBuilding(state, "govContract", 0).state;
    state = {
      ...state,
      loaded: { ...state.loaded, "9mm": 10 },
      benches: state.benches.map((bench) =>
        bench.id === state.activeBenchId ? { ...bench, loaded: { ...bench.loaded, "9mm": 10 } } : bench,
      ),
      contractLastPayoutAt: 0,
    };
    const cashAfterUnlock = state.cash;
    const later = catchUpEmpire(state, 120_000);
    expect(later.contractTick?.months).toBe(2);
    expect(later.contractTick?.stipend).toBe(18000);
    expect(later.contractTick?.roundsShot).toBe(10);
    expect(later.state.loaded["9mm"]).toBe(0);
    expect(later.state.totalShot).toBe(10);
    expect(later.state.cash).toBeCloseTo(cashAfterUnlock + 18000 + 10 * 0.28);
  });

  it("migrates an existing gov contract save onto the Army Contract month clock", () => {
    const restored = sanitizeState(
      {
        ...createInitialState(0),
        buildings: {
          reloadingRoom: true,
          property1: true,
          armsFactory: true,
          govContract: true,
          property2: false,
          refinery: false,
          nukeFacility: false,
        },
        contractLastPayoutAt: 5_000,
        cash: 444,
      },
      5_000,
    );
    expect(restored?.buildings.govContract).toBe(true);
    expect(restored?.cash).toBe(444);
    expect(restored?.contractLastPayoutAt).toBe(5_000);
  });

  it("unlocks abstract factory tiers and ships crates for cash", () => {
    let state = rich(2_000_000);
    state = unlockBuilding(state, "reloadingRoom", 0).state;
    state = unlockBuilding(state, "property1", 0).state;
    state = unlockBuilding(state, "armsFactory", 0).state;
    expect(unlockFactoryTier(state, "40mm", 0).ok).toBe(true);
    state = unlockFactoryTier(state, "40mm", 0).state;
    expect(unlockFactoryTier(state, "moab", 0).ok).toBe(false);
    state = setFactoryRunning(state, "frag", true, 0).state;
    const after = catchUpEmpire(state, 4000);
    expect(after.state.factoryLines[0].produced).toBe(2);
    expect(after.factoryCash).toBe(80);
    expect(after.state.totalShot).toBe(0);
  });

  it("restores new progression fields from a legacy save", () => {
    const legacy = sanitizeState({ ...createInitialState(0), buildings: undefined, benches: undefined }, 0);
    expect(legacy?.buildings.reloadingRoom).toBe(false);
    expect(legacy?.benches).toHaveLength(1);
    expect(legacy?.factoryLines[0].tierId).toBe("frag");
  });
});
