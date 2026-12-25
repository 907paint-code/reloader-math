import {
  Color,
  DoubleSide,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Texture,
} from "three";

export interface BenchMaterials {
  brass: MeshStandardMaterial;
  copper: MeshStandardMaterial;
  steel: MeshStandardMaterial;
  darkSteel: MeshStandardMaterial;
  aluminum: MeshStandardMaterial;
  greenIron: MeshStandardMaterial;
  dillonBlue: MeshStandardMaterial;
  dillonBlueDark: MeshStandardMaterial;
  wood: MeshStandardMaterial;
  pegboard: MeshStandardMaterial;
  blackMount: MeshStandardMaterial;
  olive: MeshStandardMaterial;
  powder: MeshStandardMaterial;
  hopper: MeshPhysicalMaterial;
  primer: MeshStandardMaterial;
  primerTip: MeshStandardMaterial;
  redTip: MeshStandardMaterial;
  ledOn: MeshStandardMaterial;
  ledOff: MeshStandardMaterial;
  rubber: MeshStandardMaterial;
  paper: MeshStandardMaterial;
  dirt: MeshStandardMaterial;
  timber: MeshStandardMaterial;
  splash: MeshStandardMaterial;
  estop: MeshStandardMaterial;
  jugBlack: MeshStandardMaterial;
  jugRed: MeshStandardMaterial;
  jugGreen: MeshStandardMaterial;
}

export function createBenchMaterials(woodMap: Texture, pegMap: Texture): BenchMaterials {
  const materials: BenchMaterials = {
    brass: new MeshStandardMaterial({
      color: 0xd8b24c,
      metalness: 0.88,
      roughness: 0.22,
    }),
    copper: new MeshStandardMaterial({
      color: 0xd1773c,
      metalness: 0.85,
      roughness: 0.24,
    }),
    steel: new MeshStandardMaterial({
      color: 0xcfd6de,
      metalness: 0.9,
      roughness: 0.25,
    }),
    darkSteel: new MeshStandardMaterial({
      color: 0x4a525a,
      metalness: 0.82,
      roughness: 0.34,
    }),
    aluminum: new MeshStandardMaterial({
      color: 0xb7c0c8,
      metalness: 0.86,
      roughness: 0.28,
    }),
    greenIron: new MeshStandardMaterial({
      color: 0x2f6a3c,
      metalness: 0.22,
      roughness: 0.58,
    }),
    dillonBlue: new MeshStandardMaterial({
      color: 0x1652a8,
      metalness: 0.24,
      roughness: 0.42,
    }),
    dillonBlueDark: new MeshStandardMaterial({
      color: 0x123f82,
      metalness: 0.28,
      roughness: 0.46,
    }),
    wood: new MeshStandardMaterial({
      map: woodMap,
      color: 0xffffff,
      metalness: 0.04,
      roughness: 0.72,
    }),
    pegboard: new MeshStandardMaterial({
      map: pegMap,
      color: 0xffffff,
      metalness: 0.02,
      roughness: 0.86,
    }),
    blackMount: new MeshStandardMaterial({
      color: 0x16181b,
      metalness: 0.72,
      roughness: 0.38,
    }),
    olive: new MeshStandardMaterial({
      color: 0x3d4a32,
      metalness: 0.22,
      roughness: 0.58,
    }),
    powder: new MeshStandardMaterial({
      color: 0x4a463c,
      metalness: 0.04,
      roughness: 0.94,
    }),
    hopper: new MeshPhysicalMaterial({
      color: 0xd7eefc,
      metalness: 0.0,
      roughness: 0.04,
      transmission: 0.92,
      thickness: 0.02,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: DoubleSide,
    }),
    primer: new MeshStandardMaterial({
      color: 0xd4b56a,
      metalness: 0.78,
      roughness: 0.32,
    }),
    primerTip: new MeshStandardMaterial({
      color: 0x2f6fd0,
      metalness: 0.2,
      roughness: 0.4,
    }),
    redTip: new MeshStandardMaterial({
      color: 0xc62828,
      metalness: 0.12,
      roughness: 0.42,
    }),
    ledOn: new MeshStandardMaterial({
      color: 0x3dcc6e,
      emissive: new Color(0x2adf6a),
      emissiveIntensity: 1.8,
      metalness: 0.2,
      roughness: 0.3,
    }),
    ledOff: new MeshStandardMaterial({
      color: 0x5a2424,
      emissive: new Color(0x3a1010),
      emissiveIntensity: 0.3,
      metalness: 0.2,
      roughness: 0.4,
    }),
    rubber: new MeshStandardMaterial({
      color: 0x1a1612,
      metalness: 0.05,
      roughness: 0.88,
    }),
    paper: new MeshStandardMaterial({
      color: 0x6b2a22,
      metalness: 0.02,
      roughness: 0.8,
    }),
    dirt: new MeshStandardMaterial({
      color: 0x6b5340,
      metalness: 0.02,
      roughness: 0.95,
    }),
    timber: new MeshStandardMaterial({
      color: 0x7a5230,
      metalness: 0.04,
      roughness: 0.78,
    }),
    splash: new MeshStandardMaterial({
      color: 0xffb347,
      emissive: new Color(0xff8a1f),
      emissiveIntensity: 1.4,
      metalness: 0.1,
      roughness: 0.4,
    }),
    estop: new MeshStandardMaterial({
      color: 0xc62828,
      metalness: 0.18,
      roughness: 0.4,
    }),
    jugBlack: new MeshStandardMaterial({
      color: 0x1c1c1c,
      metalness: 0.08,
      roughness: 0.55,
    }),
    jugRed: new MeshStandardMaterial({
      color: 0x8a2424,
      metalness: 0.08,
      roughness: 0.55,
    }),
    jugGreen: new MeshStandardMaterial({
      color: 0x2d5a34,
      metalness: 0.08,
      roughness: 0.55,
    }),
  };

  for (const material of Object.values(materials)) {
    if ("envMapIntensity" in material) {
      material.envMapIntensity = 1.15;
    }
  }
  materials.brass.envMapIntensity = 1.35;
  materials.copper.envMapIntensity = 1.25;
  materials.steel.envMapIntensity = 1.2;
  materials.wood.envMapIntensity = 0.28;
  materials.pegboard.envMapIntensity = 0.22;
  materials.wood.roughness = 0.78;
  materials.pegboard.roughness = 0.9;
  return materials;
}

export function disposeMaterials(materials: BenchMaterials): void {
  for (const material of Object.values(materials)) {
    material.dispose();
  }
}
