export type AccessoryId = "tumbler" | "bulkRack" | "steelRack";

export interface Accessory {
  id: AccessoryId;
  name: string;
  cost: number;
  note: string;
  aliases: string[];
}

export interface AccessoryState {
  tumbler: boolean;
  bulkRack: boolean;
  steelRack: boolean;
}

export const ACCESSORIES: Accessory[] = [
  {
    id: "tumbler",
    name: "Brass Tumbler",
    cost: 180,
    note: "Vibrating tumbler on the back of the bench. Scrounge Brass jumps from +10 to +35 clean brass.",
    aliases: ["tumbler", "brass", "brassumbler", "brasstumbler"],
  },
  {
    id: "bulkRack",
    name: "Bulk Component Rack",
    cost: 450,
    note: "Bulk powder and bullet cases beside the shelf. 10% discount on buying supplies.",
    aliases: ["bulk", "rack", "components", "bulkrack", "componentrack"],
  },
  {
    id: "steelRack",
    name: "AR500 Steel Target Rack",
    cost: 900,
    note: "Multi-plate steel rack in the range bay. +10% Range Drill Bonus on shooting savings.",
    aliases: ["steel", "ar500", "targets", "steelrack", "rangedrill"],
  },
];

export function emptyAccessories(): AccessoryState {
  return { tumbler: false, bulkRack: false, steelRack: false };
}

export function getAccessory(id: string): Accessory | undefined {
  return ACCESSORIES.find((entry) => entry.id === id);
}

export function findAccessory(query: string): Accessory | undefined {
  const needle = query.trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
  if (!needle) return undefined;
  return ACCESSORIES.find(
    (entry) => entry.id.toLowerCase() === needle || entry.aliases.includes(needle),
  );
}

export function nextAccessory(owned: AccessoryState): Accessory | null {
  return ACCESSORIES.find((entry) => !owned[entry.id]) ?? null;
}
