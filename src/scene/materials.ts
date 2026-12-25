import {
  Color,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Texture,
} from "three";

export interface BenchMaterials {
  brass: MeshStandardMaterial;
  copper: MeshStandardMaterial;
  steel: MeshStandardMaterial;
  darkSteel: MeshStandardMaterial;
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
  redTip: MeshStandardMaterial;
  ledOn: MeshStandardMaterial;
  ledOff: MeshStandardMaterial;
  rubber: MeshStandardMaterial;
  paper: MeshStandardMaterial;
}

export function createBenchMaterials(woodMap: Texture, pegMap: Texture): BenchMaterials {
  return {
    brass: new MeshStandardMaterial({
      color: 0xc9a24a,
      metalness: 0.92,
      roughness: 0.26,
    }),
    copper: new MeshStandardMaterial({
      color: 0xc47842,
      metalness: 0.86,
      roughness: 0.3,
    }),
    steel: new MeshStandardMaterial({
      color: 0xc5ced6,
      metalness: 0.9,
      roughness: 0.24,
    }),
    darkSteel: new MeshStandardMaterial({
      color: 0x4a525a,
      metalness: 0.82,
      roughness: 0.34,
    }),
    greenIron: new MeshStandardMaterial({
      color: 0x2c5a38,
      metalness: 0.38,
      roughness: 0.52,
    }),
    dillonBlue: new MeshStandardMaterial({
      color: 0x1d5aa6,
      metalness: 0.28,
      roughness: 0.4,
    }),
    dillonBlueDark: new MeshStandardMaterial({
      color: 0x143e78,
      metalness: 0.32,
      roughness: 0.44,
    }),
    wood: new MeshStandardMaterial({
      map: woodMap,
      color: 0xffffff,
      metalness: 0.04,
      roughness: 0.74,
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
      color: 0x3a3428,
      metalness: 0.05,
      roughness: 0.92,
    }),
    hopper: new MeshPhysicalMaterial({
      color: 0xd7e6f2,
      metalness: 0.05,
      roughness: 0.12,
      transmission: 0.72,
      thickness: 0.04,
      transparent: true,
      opacity: 0.55,
    }),
    primer: new MeshStandardMaterial({
      color: 0xd4b56a,
      metalness: 0.78,
      roughness: 0.32,
    }),
    redTip: new MeshStandardMaterial({
      color: 0xc62828,
      metalness: 0.12,
      roughness: 0.42,
    }),
    ledOn: new MeshStandardMaterial({
      color: 0x3dcc6e,
      emissive: new Color(0x2adf6a),
      emissiveIntensity: 1.6,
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
      color: 0x2a2118,
      metalness: 0.05,
      roughness: 0.88,
    }),
    paper: new MeshStandardMaterial({
      color: 0x6b2a22,
      metalness: 0.02,
      roughness: 0.8,
    }),
  };
}

export function disposeMaterials(materials: BenchMaterials): void {
  for (const material of Object.values(materials)) {
    material.dispose();
  }
}
