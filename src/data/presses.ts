export interface Press {
  id: string;
  name: string;
  shortName: string;
  cost: number;
  roundsPerSecond: number;
  intervalMs: number;
  batchPerTick: number;
  stations: string;
  note: string;
}

export const PRESSES: Press[] = [
  {
    id: "single",
    name: "Single Stage Press",
    shortName: "Single Stage",
    cost: 0,
    roundsPerSecond: 0.8,
    intervalMs: 1200,
    batchPerTick: 1,
    stations: "1 station",
    note: "Slow and steady — 1 round every 1.2s. Makes you earn the Dillon.",
  },
  {
    id: "550",
    name: "Dillon RL 550C",
    shortName: "Dillon 550",
    cost: 650,
    roundsPerSecond: 3,
    intervalMs: 333,
    batchPerTick: 1,
    stations: "4 stations, manual index",
    note: "Fast caliber swaps and nearly 4x the single-stage pace.",
  },
  {
    id: "650",
    name: "Dillon XL 650",
    shortName: "Dillon 650",
    cost: 1250,
    roundsPerSecond: 8,
    intervalMs: 250,
    batchPerTick: 2,
    stations: "5 stations, auto-index + casefeeder",
    note: "Auto-indexing with a casefeeder. Brass flies off the bench.",
  },
  {
    id: "1050",
    name: "Dillon Super 1050",
    shortName: "Dillon 1050",
    cost: 2600,
    roundsPerSecond: 18,
    intervalMs: 166,
    batchPerTick: 3,
    stations: "8 stations + primer pocket swager",
    note: "Commercial-grade progressive. Cranks out ammo cans fast.",
  },
  {
    id: "1050auto",
    name: "Dillon 1050 + Auto-Drive",
    shortName: "1050 Auto-Drive",
    cost: 5200,
    roundsPerSecond: 45,
    intervalMs: 111,
    batchPerTick: 5,
    stations: "8 stations, motorized drive",
    note: "Flip the switch and watch the ammo bin fill itself at full speed.",
  },
  {
    id: "camdex7",
    name: "Camdex Mark 7",
    shortName: "Camdex M7",
    cost: 9800,
    roundsPerSecond: 72,
    intervalMs: 125,
    batchPerTick: 9,
    stations: "10 stations, rotary progressive",
    note: "Camdex-style rotary machine. Faster than the Dillon Auto-Drive.",
  },
  {
    id: "camdexEvo",
    name: "Camdex Evolution",
    shortName: "Camdex Evo",
    cost: 18500,
    roundsPerSecond: 110,
    intervalMs: 100,
    batchPerTick: 11,
    stations: "12 stations, high-speed rotary",
    note: "Top Camdex-style machine. Highest bench rate in the room.",
  },
];

export function getPress(index: number): Press {
  return PRESSES[Math.max(0, Math.min(index, PRESSES.length - 1))] ?? PRESSES[0];
}

export function nextPress(index: number): Press | null {
  return index < PRESSES.length - 1 ? PRESSES[index + 1] : null;
}
