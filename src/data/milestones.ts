export type MilestoneId =
  | "firstBox"
  | "reloaderMath"
  | "blueKoolAid"
  | "longRangeClub"
  | "magnumBench"
  | "fullAutoDrive";

export interface Milestone {
  id: MilestoneId;
  name: string;
  note: string;
}

export const MILESTONES: Milestone[] = [
  { id: "firstBox", name: "First Box", note: "Load 50 rounds." },
  { id: "reloaderMath", name: "Reloader Math", note: "Collect $100 in range savings." },
  { id: "blueKoolAid", name: "Blue Kool-Aid", note: "Buy your first Dillon press." },
  { id: "longRangeClub", name: "Long-Range Club", note: "Unlock 6.5 Creedmoor." },
  { id: "magnumBench", name: "Magnum Bench", note: "Unlock .338 Lapua Mag." },
  { id: "fullAutoDrive", name: "Full Auto-Drive", note: "Upgrade to Dillon 1050 + Auto-Drive." },
];

export type MilestoneState = Record<MilestoneId, boolean>;

export function emptyMilestones(): MilestoneState {
  return {
    firstBox: false,
    reloaderMath: false,
    blueKoolAid: false,
    longRangeClub: false,
    magnumBench: false,
    fullAutoDrive: false,
  };
}

export function milestoneCount(state: MilestoneState): number {
  return MILESTONES.filter((entry) => state[entry.id]).length;
}
