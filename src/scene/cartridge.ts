import { CylinderGeometry, Group, LatheGeometry, Mesh } from "three";
import { getCartridgeLook, type CartridgeLook } from "../visual/profiles";
import {
  bulletLathePoints,
  cartridgeMetrics,
  caseLathePoints,
  tipLathePoints,
} from "./cartridgeProfile";
import type { BenchMaterials } from "./materials";

const LATHE_SEGMENTS = 28;

export interface CartridgeCache {
  cases: Map<string, LatheGeometry>;
  bullets: Map<string, LatheGeometry>;
  tips: Map<string, LatheGeometry>;
}

export function createCartridgeCache(): CartridgeCache {
  return { cases: new Map(), bullets: new Map(), tips: new Map() };
}

function cachedLathe(
  map: Map<string, LatheGeometry>,
  key: string,
  factory: () => LatheGeometry,
): LatheGeometry {
  const existing = map.get(key);
  if (existing) return existing;
  const geometry = factory();
  map.set(key, geometry);
  return geometry;
}

export function disposeCartridgeCache(cache: CartridgeCache): void {
  for (const geometry of cache.cases.values()) geometry.dispose();
  for (const geometry of cache.bullets.values()) geometry.dispose();
  for (const geometry of cache.tips.values()) geometry.dispose();
  cache.cases.clear();
  cache.bullets.clear();
  cache.tips.clear();
}

function enableShadows(mesh: Mesh): void {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
}

export function createCaseMesh(
  look: CartridgeLook,
  materials: BenchMaterials,
  cache: CartridgeCache,
): Mesh {
  const geometry = cachedLathe(cache.cases, look.id, () => new LatheGeometry(caseLathePoints(look), LATHE_SEGMENTS));
  const mesh = new Mesh(geometry, materials.brass);
  enableShadows(mesh);
  return mesh;
}

export function createBulletMesh(
  look: CartridgeLook,
  materials: BenchMaterials,
  cache: CartridgeCache,
): Group {
  const group = new Group();
  const geometry = cachedLathe(
    cache.bullets,
    look.id,
    () => new LatheGeometry(bulletLathePoints(look), LATHE_SEGMENTS),
  );
  const bullet = new Mesh(geometry, materials.copper);
  enableShadows(bullet);
  group.add(bullet);

  const tipPoints = tipLathePoints(look);
  if (tipPoints) {
    const tipGeometry = cachedLathe(cache.tips, look.id, () => new LatheGeometry(tipPoints, 16));
    const tip = new Mesh(tipGeometry, materials.redTip);
    enableShadows(tip);
    group.add(tip);
  }
  return group;
}

export function createCartridgeMesh(
  caliberId: string,
  finished: boolean,
  materials: BenchMaterials,
  cache: CartridgeCache,
): Group {
  const look = getCartridgeLook(caliberId);
  const metrics = cartridgeMetrics(look);
  const group = new Group();
  group.add(createCaseMesh(look, materials, cache));

  const pocket = new Mesh(
    new CylinderGeometry(metrics.caseRadius * 0.18, metrics.caseRadius * 0.18, 0.0012, 12),
    materials.darkSteel,
  );
  pocket.position.y = 0.0007;
  group.add(pocket);

  if (finished) {
    const bullet = createBulletMesh(look, materials, cache);
    bullet.position.y = metrics.caseLen - metrics.bulletLen * 0.22;
    group.add(bullet);
  }

  group.userData.metrics = metrics;
  return group;
}

export function createPrimerMesh(materials: BenchMaterials): Mesh {
  const mesh = new Mesh(new CylinderGeometry(0.0044, 0.0044, 0.0024, 14), materials.primer);
  enableShadows(mesh);
  return mesh;
}

export function pileCount(count: number, maxVisible: number): number {
  if (count <= 0) return 0;
  return Math.max(1, Math.min(maxVisible, Math.ceil(Math.log2(count + 1) * 2.4)));
}

