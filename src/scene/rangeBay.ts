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

export interface RangeBay {
  root: Group;
  update: (flash: RangeFlash | null, now: number, caliberId: string, steelRack: boolean) => boolean;
}

export function createRangeBay(materials: BenchMaterials, cache: Cache): RangeBay {
  const root = new Group();
  root.position.set(4.4, 0, 0);

  const berm = new Mesh(new BoxGeometry(2.4, 1.3, 0.5), materials.dirt);
  berm.position.set(0, 0.55, -0.7);
  berm.receiveShadow = true;
  root.add(berm);

  const ground = new Mesh(new BoxGeometry(2.6, 0.06, 1.8), materials.dirt);
  ground.position.set(0, -0.03, 0.1);
  ground.receiveShadow = true;
  root.add(ground);

  root.add(post(materials, -0.7, 0.7, -0.15));
  root.add(post(materials, 0.7, 0.7, -0.15));
  const beam = new Mesh(new BoxGeometry(1.55, 0.06, 0.08), materials.timber);
  beam.position.set(0, 1.38, -0.15);
  beam.castShadow = true;
  root.add(beam);

  const steel = new MeshStandardMaterial({
    color: 0xd5dde4,
    metalness: 0.92,
    roughness: 0.2,
  });

  const gongPivot = new Group();
  gongPivot.position.set(-0.22, 1.28, -0.12);
  root.add(gongPivot);
  const chainL = new Mesh(new CylinderGeometry(0.006, 0.006, 0.28, 8), materials.darkSteel);
  chainL.position.set(0, -0.14, 0);
  gongPivot.add(chainL);
  const gong = new Mesh(new CylinderGeometry(0.16, 0.16, 0.018, 36), steel);
  gong.rotation.x = Math.PI / 2;
  gong.position.set(0, -0.32, 0);
  gong.castShadow = true;
  gongPivot.add(gong);

  const silhouettePivot = new Group();
  silhouettePivot.position.set(0.32, 1.28, -0.12);
  root.add(silhouettePivot);
  const chainR = new Mesh(new CylinderGeometry(0.006, 0.006, 0.22, 8), materials.darkSteel);
  chainR.position.set(0, -0.11, 0);
  silhouettePivot.add(chainR);
  const silhouette = new Group();
  silhouette.position.set(0, -0.34, 0);
  const head = new Mesh(new SphereGeometry(0.045, 12, 10), steel);
  head.position.y = 0.12;
  silhouette.add(head);
  const torso = new Mesh(new BoxGeometry(0.12, 0.16, 0.016), steel);
  silhouette.add(torso);
  const legs = new Mesh(new BoxGeometry(0.08, 0.14, 0.016), steel);
  legs.position.y = -0.14;
  silhouette.add(legs);
  silhouettePivot.add(silhouette);

  const extraPlates = new Group();
  extraPlates.visible = false;
  for (let i = 0; i < 3; i += 1) {
    const plate = new Mesh(new CylinderGeometry(0.07, 0.07, 0.014, 24), steel);
    plate.rotation.x = Math.PI / 2;
    plate.position.set(-0.55 + i * 0.18, 0.55, -0.1);
    extraPlates.add(plate);
  }
  root.add(extraPlates);

  const sparks: Mesh[] = [];
  for (let i = 0; i < 16; i += 1) {
    const spark = new Mesh(
      new SphereGeometry(0.022, 8, 6),
      new MeshStandardMaterial({
        color: 0xffd27a,
        emissive: 0xffb347,
        emissiveIntensity: 2.4,
        metalness: 0.1,
        roughness: 0.3,
      }),
    );
    spark.visible = false;
    sparks.push(spark);
    root.add(spark);
  }

  const splashes: Mesh[] = [];
  for (let i = 0; i < 5; i += 1) {
    const splash = new Mesh(new CylinderGeometry(0.018, 0.018, 0.004, 12), materials.splash);
    splash.rotation.x = Math.PI / 2;
    splash.visible = false;
    splashes.push(splash);
    gongPivot.add(splash);
  }

  const spent: Mesh[] = [];
  for (let i = 0; i < 8; i += 1) {
    const brass = createCaseMesh(getCartridgeLook("9mm"), materials, cache);
    brass.visible = false;
    spent.push(brass);
    root.add(brass);
  }

  const update = (
    flash: RangeFlash | null,
    now: number,
    caliberId: string,
    steelRack: boolean,
  ): boolean => {
    extraPlates.visible = steelRack;
    if (!flash) {
      gongPivot.rotation.x = 0;
      silhouettePivot.rotation.x = 0;
      sparks.forEach((spark) => {
        spark.visible = false;
      });
      splashes.forEach((splash) => {
        splash.visible = false;
      });
      spent.forEach((brass) => {
        brass.visible = false;
      });
      return false;
    }
    const age = now - flash.startedAt;
    if (age > 4500) return false;
    const t = Math.max(0, Math.min(1, age / 4500));
    gongPivot.rotation.x = Math.sin(t * 16) * 0.28 * (1 - t);
    silhouettePivot.rotation.x = Math.sin(t * 13) * 0.22 * (1 - t);

    sparks.forEach((spark, index) => {
      const a = (index / sparks.length) * Math.PI * 2;
      const dist = 0.04 + t * (0.18 + (index % 4) * 0.03);
      spark.position.set(-0.22 + Math.cos(a) * dist, 0.96 + Math.sin(a) * dist * 0.6, 0.02 + t * 0.08);
      spark.scale.setScalar(1.5 - t);
      spark.visible = t < 0.85;
    });

    splashes.forEach((splash, index) => {
      splash.position.set(-0.04 + index * 0.02, -0.32, 0.012);
      splash.visible = t < 0.85;
    });

    const look = getCartridgeLook(caliberId);
    spent.forEach((brass, index) => {
      brass.geometry = createCaseMesh(look, materials, cache).geometry;
      brass.position.set(0.55 + t * (0.25 + index * 0.04), 0.7 - t * 0.45, 0.2 + index * 0.02);
      brass.rotation.set(0.6 + t * 2, t * 3, 0.4 + t);
      brass.visible = t > 0.05;
    });
    return true;
  };

  return { root, update };
}

function post(materials: BenchMaterials, x: number, y: number, z: number): Mesh {
  const item = new Mesh(new BoxGeometry(0.07, 1.4, 0.07), materials.timber);
  item.position.set(x, y, z);
  item.castShadow = true;
  return item;
}
