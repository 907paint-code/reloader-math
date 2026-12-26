import { useCallback, useEffect, useRef, useState } from "react";
import { LIVE_TICK_MS } from "../data/constants";
import { runCommand } from "../game/commands";
import {
  buyMaxSupplies,
  buyAccessory,
  buyNextPress,
  buySupplies,
  catchUpLoading,
  pullStroke,
  resetBench,
  scroungeBrass,
  selectOrBuyCaliber,
  setLoading,
  setBenchCaliber,
  shootAllCalibers,
  shootBenchAmmo,
  shootRounds,
} from "../game/engine";
import {
  buyExtraBench,
  focusBench,
  setBenchLoading,
  setFactoryRunning,
  setNukeRunning,
  setRefineryRunning,
  unlockBuilding,
  unlockFactoryTier,
} from "../game/buildings";
import { empireNeedsTick } from "../game/empire";
import type { BuildingId } from "../data/buildings";
import { applyMilestones } from "../game/milestones";
import type { BenchTab, GameState } from "../game/types";
import type { Milestone } from "../data/milestones";
import { bootGame, resetBootCache, saveState } from "../persist/storage";
import type { RangeFlash } from "../visual/scene";

export function useGame() {
  const [boot] = useState(bootGame);
  const [state, setState] = useState<GameState>(boot.state);
  const [tab, setTab] = useState<BenchTab>("bench");
  const [welcomeMessage, setWelcomeMessage] = useState<string | null>(
    boot.welcomeMessage,
  );
  const [resetOpen, setResetOpen] = useState(false);
  const [strokePulse, setStrokePulse] = useState(false);
  const [rangeFlash, setRangeFlash] = useState<RangeFlash | null>(null);
  const [milestoneToast, setMilestoneToast] = useState<Milestone | null>(null);
  const [contractNotice, setContractNotice] = useState<string | null>(() => {
    const latest = boot.state.logs[0]?.text ?? "";
    return latest.includes("Army Contract month closed") ? latest : null;
  });
  const contractNoticeTimer = useRef<number | null>(null);
  const milestoneTimer = useRef<number | null>(null);
  const pulseTimer = useRef<number | null>(null);
  const flashTimer = useRef<number | null>(null);
  const stateRef = useRef(state);

  const pulseStroke = useCallback(() => {
    setStrokePulse(true);
    if (pulseTimer.current !== null) window.clearTimeout(pulseTimer.current);
    pulseTimer.current = window.setTimeout(() => setStrokePulse(false), 420);
  }, []);

  const showRangeFlash = useCallback((before: GameState, after: GameState) => {
    const rounds = after.totalShot - before.totalShot;
    const amount = Number((after.cash - before.cash).toFixed(2));
    if (rounds <= 0 || amount <= 0) return;
    setRangeFlash({ amount, rounds, startedAt: performance.now() });
    if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setRangeFlash(null), 4500);
  }, []);

  const commit = useCallback((next: GameState) => {
    const applied = applyMilestones(next);
    stateRef.current = applied.state;
    setState(applied.state);
    saveState(applied.state);
    if (applied.unlocked[0]) {
      setMilestoneToast(applied.unlocked[0]);
      if (milestoneTimer.current !== null) window.clearTimeout(milestoneTimer.current);
      milestoneTimer.current = window.setTimeout(() => setMilestoneToast(null), 2800);
    }
  }, []);

  const apply = useCallback(
    (updater: (current: GameState) => GameState) => {
      commit(updater(stateRef.current));
    },
    [commit],
  );

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const tick = () => {
      const current = stateRef.current;
      if (!empireNeedsTick(current)) return;
      const beforeLoaded = current.totalLoaded;
      const next = catchUpLoading(current, Date.now()).state;
      const changed =
        next.cash !== current.cash ||
        next.totalLoaded !== current.totalLoaded ||
        next.lastTickAt !== current.lastTickAt ||
        next.fuelRods !== current.fuelRods ||
        next.deterrentUnits !== current.deterrentUnits ||
        next.contractLastPayoutAt !== current.contractLastPayoutAt ||
        next.factoryLines.some((line, index) => line.produced !== current.factoryLines[index]?.produced);
      if (changed) {
        if (next.totalLoaded > beforeLoaded) pulseStroke();
        if (next.contractLastPayoutAt !== current.contractLastPayoutAt) {
          const paid = Number((next.cash - current.cash).toFixed(2));
          const shot = next.totalShot - current.totalShot;
          setContractNotice(
            `Army Contract month closed — paid $${Math.max(0, paid).toFixed(2)} and shot ${shot} rds.`,
          );
          if (contractNoticeTimer.current !== null) window.clearTimeout(contractNoticeTimer.current);
          contractNoticeTimer.current = window.setTimeout(() => setContractNotice(null), 4200);
        }
        commit(next);
      }
    };

    const interval = window.setInterval(tick, LIVE_TICK_MS);
    const onVisibility = () => {
      if (document.visibilityState === "visible") tick();
      else saveState(catchUpLoading(stateRef.current, Date.now()).state);
    };
    const onPageHide = () => {
      const next = catchUpLoading(stateRef.current, Date.now()).state;
      stateRef.current = next;
      saveState(next);
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      if (pulseTimer.current !== null) window.clearTimeout(pulseTimer.current);
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
      if (milestoneTimer.current !== null) window.clearTimeout(milestoneTimer.current);
      if (contractNoticeTimer.current !== null) window.clearTimeout(contractNoticeTimer.current);
    };
  }, [commit, pulseStroke]);

  const buy = useCallback((qty: number) => apply((current) => buySupplies(current, qty).state), [apply]);
  const buyBenchSupplies = useCallback(
    (benchId: number, qty: number) =>
      apply((current) => {
        const bench = current.benches.find((entry) => entry.id === benchId);
        return buySupplies(current, qty, Date.now(), bench?.activeCaliberId ?? current.activeCaliberId).state;
      }),
    [apply],
  );
  const swapBenchCaliber = useCallback(
    (benchId: number) =>
      apply((current) => {
        const bench = current.benches.find((entry) => entry.id === benchId);
        if (!bench) return current;
        const owned = current.ownedCalibers;
        const index = Math.max(0, owned.indexOf(bench.activeCaliberId));
        const nextId = owned[(index + 1) % owned.length] ?? bench.activeCaliberId;
        return setBenchCaliber(current, benchId, nextId).state;
      }),
    [apply],
  );
  const shootBench = useCallback(
    (benchId: number) => {
      const before = stateRef.current;
      const result = shootBenchAmmo(before, benchId);
      commit(result.state);
      if (result.ok) showRangeFlash(before, result.state);
    },
    [commit, showRangeFlash],
  );
  const buyMax = useCallback(() => apply((current) => buyMaxSupplies(current).state), [apply]);
  const brass = useCallback(() => apply((current) => scroungeBrass(current).state), [apply]);
  const pull = useCallback(() => {
    apply((current) => {
      const result = pullStroke(current);
      if (result.ok) pulseStroke();
      return result.state;
    });
  }, [apply, pulseStroke]);
  const toggleLoading = useCallback(() => {
    apply((current) => setLoading(current, !current.isLoading).state);
  }, [apply]);
  const shoot = useCallback(
    (qty?: number) => {
      const before = stateRef.current;
      const result = shootRounds(before, qty);
      commit(result.state);
      if (result.ok) showRangeFlash(before, result.state);
    },
    [commit, showRangeFlash],
  );
  const shootRangeDay = useCallback(() => {
    const before = stateRef.current;
    const result = shootAllCalibers(before);
    commit(result.state);
    if (result.ok) showRangeFlash(before, result.state);
  }, [commit, showRangeFlash]);
  const chooseCaliber = useCallback(
    (id: string) => apply((current) => selectOrBuyCaliber(current, id).state),
    [apply],
  );
  const upgradePress = useCallback(
    () => apply((current) => buyNextPress(current).state),
    [apply],
  );
  const upgradeAccessory = useCallback(
    (id: string) => apply((current) => buyAccessory(current, id).state),
    [apply],
  );
  const build = useCallback(
    (id: BuildingId) => apply((current) => unlockBuilding(catchUpLoading(current).state, id).state),
    [apply],
  );
  const addBench = useCallback(
    () => apply((current) => buyExtraBench(catchUpLoading(current).state).state),
    [apply],
  );
  const selectBench = useCallback(
    (benchId: number) => apply((current) => focusBench(catchUpLoading(current).state, benchId).state),
    [apply],
  );
  const toggleBench = useCallback(
    (benchId: number) =>
      apply((current) => {
        const caught = catchUpLoading(current).state;
        const bench = caught.benches.find((entry) => entry.id === benchId);
        return setBenchLoading(caught, benchId, !bench?.isLoading).state;
      }),
    [apply],
  );
  const unlockTier = useCallback(
    (tierId: string) => apply((current) => unlockFactoryTier(catchUpLoading(current).state, tierId).state),
    [apply],
  );
  const toggleFactory = useCallback(
    (tierId: string) =>
      apply((current) => {
        const caught = catchUpLoading(current).state;
        const line = caught.factoryLines.find((entry) => entry.tierId === tierId);
        return setFactoryRunning(caught, tierId, !line?.running).state;
      }),
    [apply],
  );
  const toggleRefinery = useCallback(
    () =>
      apply((current) => {
        const caught = catchUpLoading(current).state;
        return setRefineryRunning(caught, !caught.refineryRunning).state;
      }),
    [apply],
  );
  const toggleNuke = useCallback(
    () =>
      apply((current) => {
        const caught = catchUpLoading(current).state;
        return setNukeRunning(caught, !caught.nukeRunning).state;
      }),
    [apply],
  );
  const submitCommand = useCallback(
    (raw: string) => {
      const before = stateRef.current;
      const result = runCommand(before, raw);
      if (result.requestReset) {
        setResetOpen(true);
        return;
      }
      const verb = raw.trim().toLowerCase().split(/\s+/)[0];
      if ((verb === "pull" || verb === "stroke") && result.ok) pulseStroke();
      commit(result.state);
      if ((verb === "shoot" || verb === "range") && result.ok) {
        showRangeFlash(before, result.state);
      }
    },
    [commit, pulseStroke, showRangeFlash],
  );
  const confirmReset = useCallback(() => {
    resetBootCache();
    const next = resetBench();
    commit(next);
    setResetOpen(false);
    setWelcomeMessage(null);
    setTab("bench");
  }, [commit]);

  return {
    state,
    tab,
    setTab,
    welcomeMessage,
    dismissWelcome: () => setWelcomeMessage(null),
    resetOpen,
    setResetOpen,
    confirmReset,
    strokePulse,
    rangeFlash,
    milestoneToast,
    contractNotice,
    buy,
    buyBenchSupplies,
    swapBenchCaliber,
    shootBench,
    buyMax,
    brass,
    pull,
    toggleLoading,
    shoot,
    shootRangeDay,
    chooseCaliber,
    upgradePress,
    upgradeAccessory,
    build,
    addBench,
    selectBench,
    toggleBench,
    unlockTier,
    toggleFactory,
    toggleRefinery,
    toggleNuke,
    submitCommand,
  };
}
