export type BulletStyle = "rn" | "spitzer" | "bthp" | "vld" | "scenar";

export interface CartridgeLook {
  id: string;
  kind: "pistol" | "rifle";
  caseLen: number;
  caseWidth: number;
  neckWidth: number;
  shoulder: number;
  bulletLen: number;
  bullet: BulletStyle;
  tipColor?: string;
}

export const CARTRIDGE_LOOKS: Record<string, CartridgeLook> = {
  "9mm": {
    id: "9mm",
    kind: "pistol",
    caseLen: 19.2,
    caseWidth: 9.9,
    neckWidth: 9.7,
    shoulder: 0,
    bulletLen: 12.4,
    bullet: "rn",
  },
  "45acp": {
    id: "45acp",
    kind: "pistol",
    caseLen: 22.8,
    caseWidth: 12.1,
    neckWidth: 12,
    shoulder: 0,
    bulletLen: 14.2,
    bullet: "rn",
  },
  "223": {
    id: "223",
    kind: "rifle",
    caseLen: 44.7,
    caseWidth: 9.6,
    neckWidth: 6.4,
    shoulder: 0.42,
    bulletLen: 16.8,
    bullet: "spitzer",
  },
  "300blk": {
    id: "300blk",
    kind: "rifle",
    caseLen: 34.7,
    caseWidth: 9.6,
    neckWidth: 7.8,
    shoulder: 0.38,
    bulletLen: 18.4,
    bullet: "spitzer",
  },
  "308": {
    id: "308",
    kind: "rifle",
    caseLen: 51.2,
    caseWidth: 12,
    neckWidth: 8.6,
    shoulder: 0.4,
    bulletLen: 22.5,
    bullet: "bthp",
  },
  "65cm": {
    id: "65cm",
    kind: "rifle",
    caseLen: 48.8,
    caseWidth: 12,
    neckWidth: 7.6,
    shoulder: 0.46,
    bulletLen: 26.4,
    bullet: "vld",
    tipColor: "#c62828",
  },
  "338lm": {
    id: "338lm",
    kind: "rifle",
    caseLen: 69.2,
    caseWidth: 14.9,
    neckWidth: 9.5,
    shoulder: 0.44,
    bulletLen: 32.5,
    bullet: "scenar",
  },
};

export function getCartridgeLook(caliberId: string): CartridgeLook {
  return CARTRIDGE_LOOKS[caliberId] ?? CARTRIDGE_LOOKS["9mm"];
}

export interface PressLook {
  id: string;
  family: "single" | "dillon" | "camdex";
  stations: number;
  casefeeder: boolean;
  swager: boolean;
  autoDrive: boolean;
  catchStyle: "tray" | "bin" | "can";
}

export const PRESS_LOOKS: PressLook[] = [
  {
    id: "single",
    family: "single",
    stations: 1,
    casefeeder: false,
    swager: false,
    autoDrive: false,
    catchStyle: "tray",
  },
  {
    id: "550",
    family: "dillon",
    stations: 4,
    casefeeder: false,
    swager: false,
    autoDrive: false,
    catchStyle: "bin",
  },
  {
    id: "650",
    family: "dillon",
    stations: 5,
    casefeeder: true,
    swager: false,
    autoDrive: false,
    catchStyle: "bin",
  },
  {
    id: "1050",
    family: "dillon",
    stations: 8,
    casefeeder: true,
    swager: true,
    autoDrive: false,
    catchStyle: "can",
  },
  {
    id: "1050auto",
    family: "dillon",
    stations: 8,
    casefeeder: true,
    swager: true,
    autoDrive: true,
    catchStyle: "can",
  },
  {
    id: "camdex7",
    family: "camdex",
    stations: 10,
    casefeeder: true,
    swager: true,
    autoDrive: true,
    catchStyle: "can",
  },
  {
    id: "camdexEvo",
    family: "camdex",
    stations: 12,
    casefeeder: true,
    swager: true,
    autoDrive: true,
    catchStyle: "can",
  },
];

export function getPressLook(pressIndex: number): PressLook {
  return PRESS_LOOKS[Math.max(0, Math.min(pressIndex, PRESS_LOOKS.length - 1))] ?? PRESS_LOOKS[0];
}
