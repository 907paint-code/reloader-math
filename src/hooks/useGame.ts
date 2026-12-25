import { useCallback, useEffect, useRef, useState } from "react";
import { LIVE_TICK_MS } from "../data/constants";
import { runCommand } from "../game/commands";
import {
  buyMaxSupplies,
  buyNextPress,
  buySupplies,
  catchUpLoading,
  pullStroke,
  resetBench,
  scroungeBrass,
  selectOrBuyCaliber,
  setLoading,
  shootAllCalibers,
  shootRounds,
} from "../game/engine";
import type { BenchTab, GameState } from "../game/types";
import { bootGame, resetBootCache, saveState } from "../persist/storage";

export function useGame() {
  const [boot] = useState(bootGame);
  const [state, setState] = useState<GameState>(boot.state);
  const [tab, setTab] = useState<BenchTab>("bench");
  const [welcomeMessage, setWelcomeMessage] = useState<string | null>(
    boot.welcomeMessage,
  );
  const [resetOpen, setResetOpen] = useState(false);
  const [strokePulse, setStrokePulse] = useState(false);
  const pulseTimer = useRef<number | null>(null);
  const stateRef = useRef(state);

  const pulseStroke = useCallback(() => {
    setStrokePulse(true);
    if (pulseTimer.current !== null) window.clearTimeout(pulseTimer.current);
    pulseTimer.current = window.setTimeout(() => setStrokePulse(false), 110);
  }, []);

  const commit = useCallback((next: GameState) => {
    stateRef.current = next;
    setState(next);
    saveState(next);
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
      if (!current.isLoading) return;
      const beforeLoaded = current.totalLoaded;
      const next = catchUpLoading(current, Date.now()).state;
      if (next !== current) {
        if (next.totalLoaded > beforeLoaded) pulseStroke();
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
    };
  }, [commit, pulseStroke]);

  const buy = useCallback((qty: number) => apply((current) => buySupplies(current, qty).state), [apply]);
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
    (qty?: number) => apply((current) => shootRounds(current, qty).state),
    [apply],
  );
  const shootRangeDay = useCallback(
    () => apply((current) => shootAllCalibers(current).state),
    [apply],
  );
  const chooseCaliber = useCallback(
    (id: string) => apply((current) => selectOrBuyCaliber(current, id).state),
    [apply],
  );
  const upgradePress = useCallback(
    () => apply((current) => buyNextPress(current).state),
    [apply],
  );
  const submitCommand = useCallback(
    (raw: string) => {
      const result = runCommand(stateRef.current, raw);
      if (result.requestReset) {
        setResetOpen(true);
        return;
      }
      if (raw.trim().toLowerCase().startsWith("pull") && result.ok) pulseStroke();
      commit(result.state);
    },
    [commit, pulseStroke],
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
    buy,
    buyMax,
    brass,
    pull,
    toggleLoading,
    shoot,
    shootRangeDay,
    chooseCaliber,
    upgradePress,
    submitCommand,
  };
}
