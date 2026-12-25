import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";
import { getCartridgeLook } from "../visual/profiles";
import { createCaseMesh, type CartridgeCache } from "./cartridge";
import type { BenchMaterials } from "./materials";
import type { RangeFlash } from "../visual/scene";

type Cache = CartridgeCache;

export interface RangeFx {
  root: Group;
  update: (flash: RangeFlash | null, now: number, caliberId: string) => boolean;
}

export function createRangeFx(materials: BenchMaterials, cache: Cache): RangeFx {
  const root = new Group();
  root.visible = false;

  const steel = new MeshStandardMaterial({
    color: 0xb7c0c8,
    metalness: 0.92,
    roughness: 0.22,
  });
  const dark = new MeshStandardMaterial({
    color: 0x2a3036,
    metalness: 0.4,
    roughness: 0.5,
  });

  const gong = new Mesh(new CylinderGeometry(0.13, 0.13, 0.016, 36), steel);
  gong.rotation.x = Math.PI / 2;
  gong.castShadow = true;
  root.add(gong);

  const rim = new Mesh(new CylinderGeometry(0.145, 0.145, 0.01, 36), steel);
  rim.rotation.x = Math.PI / 2;
  rim.position.z = -0.004;
  root.add(rim);

  const ring = new Mesh(new CylinderGeometry(0.055, 0.055, 0.018, 28), dark);
  ring.rotation.x = Math.PI / 2;
  ring.position.z = 0.006;
  root.add(ring);

  const chain = new Mesh(new CylinderGeometry(0.004, 0.004, 0.12, 8), materials.darkSteel);
  chain.position.set(0, 0.18, -0.01);
  root.add(chain);

  const silhouette = new Group();
  const plate = new Mesh(new BoxGeometry(0.11, 0.2, 0.008), dark);
  plate.position.y = -0.04;
  silhouette.add(plate);
  const head = new Mesh(new SphereGeometry(0.022, 12, 10), steel);
  head.position.y = 0.05;
  silhouette.add(head);
  const torso = new Mesh(new BoxGeometry(0.07, 0.08, 0.012), steel);
  torso.position.y = -0.02;
  silhouette.add(torso);
  const legs = new Mesh(new BoxGeometry(0.045, 0.07, 0.012), steel);
  legs.position.y = -0.1;
  silhouette.add(legs);
  silhouette.position.set(0.26, 0.02, 0.02);
  root.add(silhouette);

  const stand = new Mesh(new CylinderGeometry(0.008, 0.01, 0.22, 10), materials.darkSteel);
  stand.position.set(0.24, -0.22, -0.02);
  root.add(stand);

  const sparks: Mesh[] = [];
  for (let i = 0; i < 18; i += 1) {
    const spark = new Mesh(
      new SphereGeometry(0.01, 8, 6),
      new MeshStandardMaterial({
        color: 0xffd27a,
        emissive: 0xffb347,
        emissiveIntensity: 2.2,
        metalness: 0.1,
        roughness: 0.3,
      }),
    );
    sparks.push(spark);
    root.add(spark);
  }

  const spent: Mesh[] = [];
  for (let i = 0; i < 7; i += 1) {
    const brass = createCaseMesh(getCartridgeLook("9mm"), materials, cache);
    spent.push(brass);
    root.add(brass);
  }

  root.position.set(0.0, 0.04, -0.78);
  root.scale.setScalar(1);

  const update = (flash: RangeFlash | null, now: number, caliberId: string): boolean => {
    if (!flash) {
      root.visible = false;
      return false;
    }
    const age = now - flash.startedAt;
    if (age > 2200) {
      root.visible = false;
      return false;
    }
    const t = Math.max(0, Math.min(1, age / 2200));
    root.visible = true;
    gong.rotation.z = Math.sin(t * 18) * 0.08 * (1 - t);
    silhouette.rotation.z = Math.sin(t * 14) * 0.06 * (1 - t);

    sparks.forEach((spark, index) => {
      const a = (index / sparks.length) * Math.PI * 2;
      const dist = 0.05 + t * (0.16 + (index % 4) * 0.04);
      spark.position.set(Math.cos(a) * dist, Math.sin(a * 1.3) * dist * 0.75, 0.06 + t * 0.1);
      spark.scale.setScalar(1.6 - t);
      spark.visible = t < 0.75;
    });

    const look = getCartridgeLook(caliberId);
    spent.forEach((brass, index) => {
      brass.geometry = createCaseMesh(look, materials, cache).geometry;
      const drift = t * (0.18 + index * 0.03);
      brass.position.set(-0.22 + index * 0.06 + drift * 0.4, -0.08 - t * 0.22, 0.08 + index * 0.01);
      brass.rotation.set(0.8 + t * 2, t * 3 + index, 0.4 + t);
      brass.visible = t > 0.08;
    });

    return true;
  };

  return { root, update };
}
