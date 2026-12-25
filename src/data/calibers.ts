export interface Caliber {
  id: string;
  name: string;
  shortName: string;
  aliases: string[];
  recipe: string;
  factoryPrice: number;
  reloadCost: number;
  dieCost: number;
  minPressIndex: number;
}

export const CALIBERS: Caliber[] = [
  {
    id: "9mm",
    name: "9mm Luger",
    shortName: "9mm",
    aliases: ["9mm", "9", "luger", "9mmluger"],
    recipe: "115 gr FMJ · 4.4 gr powder · Small Pistol",
    factoryPrice: 0.28,
    reloadCost: 0.16,
    dieCost: 0,
    minPressIndex: 0,
  },
  {
    id: "223",
    name: ".223 Rem / 5.56",
    shortName: ".223",
    aliases: ["223", ".223", "556", "5.56", "223rem"],
    recipe: "55 gr FMJ · 24.5 gr powder · Small Rifle",
    factoryPrice: 0.52,
    reloadCost: 0.28,
    dieCost: 95,
    minPressIndex: 0,
  },
  {
    id: "45acp",
    name: ".45 ACP",
    shortName: ".45 ACP",
    aliases: ["45", "45acp", ".45", ".45acp", "acp"],
    recipe: "230 gr RN · 5.2 gr powder · Large Pistol",
    factoryPrice: 0.5,
    reloadCost: 0.24,
    dieCost: 120,
    minPressIndex: 0,
  },
  {
    id: "300blk",
    name: ".300 Blackout",
    shortName: ".300 BLK",
    aliases: ["300", "300blk", ".300", "blackout", "300blackout"],
    recipe: "147 gr FMJ · 17.0 gr powder · Small Rifle",
    factoryPrice: 0.85,
    reloadCost: 0.4,
    dieCost: 185,
    minPressIndex: 1,
  },
  {
    id: "308",
    name: ".308 Winchester",
    shortName: ".308 Win",
    aliases: ["308", ".308", "308win", "winchester"],
    recipe: "168 gr BTHP · 43.0 gr powder · Large Rifle",
    factoryPrice: 1.15,
    reloadCost: 0.52,
    dieCost: 260,
    minPressIndex: 1,
  },
  {
    id: "65cm",
    name: "6.5 Creedmoor",
    shortName: "6.5 CM",
    aliases: ["65", "65cm", "6.5", "6.5cm", "creedmoor", "65creedmoor"],
    recipe: "140 gr ELD-M · 41.5 gr powder · Large Rifle",
    factoryPrice: 1.55,
    reloadCost: 0.68,
    dieCost: 380,
    minPressIndex: 2,
  },
  {
    id: "338lm",
    name: ".338 Lapua Mag",
    shortName: ".338 LM",
    aliases: ["338", "338lm", ".338", "lapua", "338lapua"],
    recipe: "250 gr Scenar · 86.0 gr powder · Large Rifle Mag",
    factoryPrice: 5.5,
    reloadCost: 1.95,
    dieCost: 850,
    minPressIndex: 3,
  },
];

export const STARTER_CALIBER_ID = "9mm";

export function getCaliber(id: string): Caliber {
  return CALIBERS.find((caliber) => caliber.id === id) ?? CALIBERS[0];
}

export function findCaliber(query: string): Caliber | undefined {
  const needle = query.trim().toLowerCase().replace(/\s+/g, "");
  if (!needle) return undefined;
  return CALIBERS.find((caliber) => {
    if (caliber.id === needle) return true;
    if (caliber.aliases.includes(needle)) return true;
    const compactName = caliber.name.toLowerCase().replace(/[^a-z0-9.]+/g, "");
    const compactShort = caliber.shortName.toLowerCase().replace(/[^a-z0-9.]+/g, "");
    return compactName.includes(needle) || compactShort.includes(needle);
  });
}

export function emptyCaliberMap(seedNineMm = 0): Record<string, number> {
  const map: Record<string, number> = {};
  for (const caliber of CALIBERS) {
    map[caliber.id] = caliber.id === STARTER_CALIBER_ID ? seedNineMm : 0;
  }
  return map;
}

export function netPerRound(caliber: Caliber): number {
  return caliber.factoryPrice - caliber.reloadCost;
}
