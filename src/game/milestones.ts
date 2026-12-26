import { MILESTONES, type Milestone, type MilestoneId } from "../data/milestones";
import { bestPressIndex } from "./empire";
import { appendLog } from "./state";
import type { GameState } from "./types";

export function earnedMilestones(state: GameState): MilestoneId[] {
  const earned: MilestoneId[] = [];
  const pressIndex = bestPressIndex(state);
  if (state.totalLoaded >= 50) earned.push("firstBox");
  if (state.totalNetSaved >= 100) earned.push("reloaderMath");
  if (pressIndex >= 1) earned.push("blueKoolAid");
  if (state.ownedCalibers.includes("65cm")) earned.push("longRangeClub");
  if (state.ownedCalibers.includes("338lm")) earned.push("magnumBench");
  if (pressIndex >= 4) earned.push("fullAutoDrive");
  return earned;
}

export function applyMilestones(state: GameState, now = Date.now()): { state: GameState; unlocked: Milestone[] } {
  const unlocked: Milestone[] = [];
  let next = state;
  for (const id of earnedMilestones(state)) {
    if (next.milestones[id]) continue;
    const milestone = MILESTONES.find((entry) => entry.id === id);
    if (!milestone) continue;
    next = {
      ...next,
      milestones: { ...next.milestones, [id]: true },
    };
    next = appendLog(next, `Milestone unlocked: ${milestone.name}.`, "success", now);
    unlocked.push(milestone);
  }
  return { state: next, unlocked };
}
