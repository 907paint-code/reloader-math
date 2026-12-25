import { describe, expect, it } from "vitest";
import { getCaliber } from "../data/calibers";
import { getPress } from "../data/presses";
import { runCommand } from "./commands";
import {
  applyOfflineProgress,
  buyAccessory,
  buySupplies,
  catchUpLoading,
  pullStroke,
  scroungeBrass,
  setLoading,
  shootRounds,
} from "./engine";
import { applyMilestones } from "./milestones";
import { createInitialState, sanitizeState } from "./state";

describe("Reloader Math engine", () => {
  it("starts with the requested bench", () => {
    const state = createInitialState(1_000);
    expect(state.cash).toBe(150);
    expect(state.pressIndex).toBe(0);
    expect(state.ownedCalibers).toEqual(["9mm"]);
    expect(state.supplies["9mm"]).toBe(50);
    expect(state.loaded["9mm"]).toBe(0);
    expect(state.isLoading).toBe(false);
    expect(getPress(0).roundsPerSecond).toBe(0.8);
  });

  it("loads one single-stage round per 1.2s stroke", () => {
    const start = createInitialState(0);
    const loading = setLoading(start, true, 0).state;
    const after = catchUpLoading(loading, 1200);
    expect(after.roundsLoaded).toBe(1);
    expect(after.state.supplies["9mm"]).toBe(49);
    expect(after.state.loaded["9mm"]).toBe(1);
  });

  it("does not catch up when the press was stopped", () => {
    const start = createInitialState(0);
    const after = applyOfflineProgress(start, 12_000);
    expect(after.report.roundsLoaded).toBe(0);
    expect(after.state.loaded["9mm"]).toBe(0);
    expect(after.state.supplies["9mm"]).toBe(50);
  });

  it("catches up offline loading and caps at available supplies", () => {
    const start = setLoading(createInitialState(0), true, 0).state;
    const after = applyOfflineProgress(start, 120_000);
    expect(after.report.roundsLoaded).toBe(50);
    expect(after.state.supplies["9mm"]).toBe(0);
    expect(after.state.loaded["9mm"]).toBe(50);
    expect(after.report.ranOutOfSupplies).toBe(true);
  });

  it("preserves leftover interval time after catch-up", () => {
    const start = setLoading(createInitialState(0), true, 0).state;
    const after = catchUpLoading(start, 2500);
    expect(after.roundsLoaded).toBe(2);
    expect(after.state.lastTickAt).toBe(2400);
  });

  it("matches Dillon 650 pace of 8 rounds per second", () => {
    const start = {
      ...setLoading(createInitialState(0), true, 0).state,
      pressIndex: 2,
      supplies: { ...createInitialState(0).supplies, "9mm": 100 },
    };
    const after = catchUpLoading(start, 1000);
    expect(after.roundsLoaded).toBe(8);
  });

  it("does not bank idle waiting time after supplies run out", () => {
    const empty = {
      ...setLoading(createInitialState(0), true, 0).state,
      supplies: { ...createInitialState(0).supplies, "9mm": 0 },
    };
    const waited = catchUpLoading(empty, 10_000).state;
    expect(waited.lastTickAt).toBe(10_000);
    const restocked = buySupplies(waited, 50, 10_000).state;
    const later = catchUpLoading(restocked, 10_000);
    expect(later.roundsLoaded).toBe(0);
  });

  it("collects factory retail only when rounds are shot", () => {
    let state = createInitialState(0);
    state = pullStroke(state, 0).state;
    expect(state.cash).toBe(150);
    expect(state.loaded["9mm"]).toBe(1);

    const shot = shootRounds(state, 1, 0).state;
    const nine = getCaliber("9mm");
    expect(shot.loaded["9mm"]).toBe(0);
    expect(shot.cash).toBe(150 + nine.factoryPrice);
    expect(shot.totalNetSaved).toBeCloseTo(nine.factoryPrice - nine.reloadCost);
  });

  it("parses command-bar actions", () => {
    let state = createInitialState(0);
    state = runCommand(state, "buy 50", 0).state;
    expect(state.supplies["9mm"]).toBe(100);
    state = runCommand(state, "load", 0).state;
    expect(state.isLoading).toBe(true);
    state = runCommand(state, "stop", 1200).state;
    expect(state.isLoading).toBe(false);
    expect(state.loaded["9mm"]).toBe(1);
    const reset = runCommand(state, "reset", 1200);
    expect(reset.requestReset).toBe(true);
  });

  it("installs bench accessories and applies their bonuses", () => {
    let state = { ...createInitialState(0), cash: 2000 };
    state = buyAccessory(state, "tumbler", 0).state;
    expect(state.accessories.tumbler).toBe(true);
    expect(state.cash).toBe(1820);
    state = scroungeBrass(state, 0).state;
    expect(state.supplies["9mm"]).toBe(85);

    state = buyAccessory(state, "bulk", 0).state;
    expect(state.cash).toBe(1370);
    const discounted = buySupplies(state, 100, 0).state;
    expect(discounted.cash).toBeCloseTo(1370 - 100 * 0.16 * 0.9);

    state = { ...discounted, loaded: { ...discounted.loaded, "9mm": 10 } };
    state = buyAccessory(state, "steel", 0).state;
    const shot = shootRounds(state, 10, 0).state;
    expect(shot.cash).toBeCloseTo(state.cash + 10 * 0.28 * 1.1);
  });

  it("persists accessories through sanitize and command upgrades", () => {
    const bought = runCommand({ ...createInitialState(0), cash: 500 }, "upgrade tumbler", 0).state;
    expect(bought.accessories.tumbler).toBe(true);
    const restored = sanitizeState(JSON.parse(JSON.stringify(bought)), 0);
    expect(restored?.accessories.tumbler).toBe(true);
    expect(restored?.accessories.bulkRack).toBe(false);
    const legacy = sanitizeState({ ...createInitialState(0), accessories: undefined }, 0);
    expect(legacy?.accessories).toEqual({ tumbler: false, bulkRack: false, steelRack: false });
  });

  it("unlocks and persists bench milestones", () => {
    const loaded = applyMilestones({ ...createInitialState(0), totalLoaded: 50 }, 0);
    expect(loaded.unlocked.map((entry) => entry.id)).toEqual(["firstBox"]);
    expect(loaded.state.milestones.firstBox).toBe(true);

    const saved = applyMilestones(
      {
        ...createInitialState(0),
        totalNetSaved: 100,
        pressIndex: 4,
        ownedCalibers: ["9mm", "65cm", "338lm"],
      },
      0,
    ).state;
    expect(saved.milestones.reloaderMath).toBe(true);
    expect(saved.milestones.blueKoolAid).toBe(true);
    expect(saved.milestones.longRangeClub).toBe(true);
    expect(saved.milestones.magnumBench).toBe(true);
    expect(saved.milestones.fullAutoDrive).toBe(true);

    const restored = sanitizeState(JSON.parse(JSON.stringify(saved)), 0);
    expect(restored?.milestones.fullAutoDrive).toBe(true);
    expect(restored?.milestones.firstBox).toBe(false);
    const legacy = sanitizeState({ ...createInitialState(0), milestones: undefined }, 0);
    expect(legacy?.milestones.firstBox).toBe(false);
  });
});
