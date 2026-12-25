export type BuildingId =
  | "garage"
  | "reloadingRoom"
  | "property1"
  | "armsFactory"
  | "govContract"
  | "property2"
  | "refinery"
  | "nukeFacility";

export interface BuildingDef {
  id: BuildingId;
  name: string;
  cost: number;
  requires: BuildingId | null;
  note: string;
}

export const MAX_BENCHES = 6;
export const EXTRA_BENCH_COST = 2500;
export const RELOADING_ROOM_COST = 12000;

export const BUILDINGS: BuildingDef[] = [
  {
    id: "garage",
    name: "Starter Garage Bench",
    cost: 0,
    requires: null,
    note: "The original single-press bench. Load, shoot, and collect the savings.",
  },
  {
    id: "reloadingRoom",
    name: "Reloading Room",
    cost: RELOADING_ROOM_COST,
    requires: "garage",
    note: "A dedicated room that can hold up to 6 press benches.",
  },
  {
    id: "property1",
    name: "Industrial Property",
    cost: 75000,
    requires: "reloadingRoom",
    note: "First industrial site. Required before the Arms Factory can be built.",
  },
  {
    id: "armsFactory",
    name: "Arms Factory",
    cost: 150000,
    requires: "property1",
    note: "Arcade production lines that turn abstract product tiers into cash.",
  },
  {
    id: "govContract",
    name: "Army Contract",
    cost: 250000,
    requires: "armsFactory",
    note: "Pays / Shoots Monthly. The army settles loaded ammo and pays the contract with no manual range trip.",
  },
  {
    id: "property2",
    name: "Second Industrial Site",
    cost: 500000,
    requires: "govContract",
    note: "A second property for the late-game facilities.",
  },
  {
    id: "refinery",
    name: "Uranium Refinery",
    cost: 1200000,
    requires: "property2",
    note: "Abstract plant that turns a fictional feedstock into fuel rods for cash.",
  },
  {
    id: "nukeFacility",
    name: "Nuke Production Facility",
    cost: 5000000,
    requires: "refinery",
    note: "Final abstract line. Consumes fuel rods and ships Deterrent Units for huge payouts.",
  },
];

export interface FactoryTier {
  id: string;
  name: string;
  unlockCost: number;
  intervalMs: number;
  payout: number;
  note: string;
}

export const FACTORY_TIERS: FactoryTier[] = [
  {
    id: "frag",
    name: "Frag Grenades",
    unlockCost: 0,
    intervalMs: 2000,
    payout: 40,
    note: "Entry factory product. Ships as a sealed crate.",
  },
  {
    id: "40mm",
    name: "40mm",
    unlockCost: 8000,
    intervalMs: 2500,
    payout: 120,
    note: "Next crate tier on the factory ladder.",
  },
  {
    id: "mortar",
    name: "Mortar Rounds",
    unlockCost: 28000,
    intervalMs: 3000,
    payout: 320,
    note: "Heavier factory crate with a larger payout.",
  },
  {
    id: "artillery",
    name: "Artillery Shells",
    unlockCost: 90000,
    intervalMs: 4000,
    payout: 900,
    note: "Bulk factory order for the mid ladder.",
  },
  {
    id: "cruise",
    name: "Cruise Missile",
    unlockCost: 280000,
    intervalMs: 6000,
    payout: 3200,
    note: "Late factory tier. Abstract product, cash on ship.",
  },
  {
    id: "moab",
    name: "MOAB",
    unlockCost: 900000,
    intervalMs: 10000,
    payout: 14000,
    note: "Top factory crate. Highest arcade payout on the ladder.",
  },
];

export const CONTRACT_INTERVAL_MS = 60_000;
export const CONTRACT_PAYOUT = 9000;
export const CONTRACT_MONTH_LABEL = "1 in-game month";
export const REFINERY_INTERVAL_MS = 4000;
export const REFINERY_ROD_VALUE = 1800;
export const NUKE_INTERVAL_MS = 8000;
export const NUKE_PAYOUT = 28000;

export function getBuilding(id: BuildingId): BuildingDef {
  return BUILDINGS.find((entry) => entry.id === id) ?? BUILDINGS[0];
}

export function getFactoryTier(id: string): FactoryTier | undefined {
  return FACTORY_TIERS.find((entry) => entry.id === id);
}
