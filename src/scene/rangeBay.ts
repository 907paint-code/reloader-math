import {
  BoxGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Path,
  Shape,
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

  const berm = new Mesh(new BoxGeometry(2.6, 1.45, 0.7), materials.dirt);
  berm.position.set(0, 0.62, -0.78);
  berm.receiveShadow = true;
  root.add(berm);
  const bermCap = new Mesh(new BoxGeometry(2.6, 0.18, 0.9), materials.dirt);
  bermCap.position.set(0, 1.28, -0.62);
  bermCap.rotation.x = -0.18;
  root.add(bermCap);

  const ground = new Mesh(new BoxGeometry(2.8, 0.06, 2.0), materials.dirt);
  ground.position.set(0, -0.03, 0.15);
  ground.receiveShadow = true;
  root.add(ground);

  root.add(post(materials, -0.78, 0.72, -0.18));
  root.add(post(materials, 0.78, 0.72, -0.18));
  const beam = new Mesh(new BoxGeometry(1.7, 0.07, 0.09), materials.timber);
  beam.position.set(0, 1.42, -0.18);
  beam.castShadow = true;
  root.add(beam);
  root.add(meshBox(0.08, 0.08, 0.42, materials.darkSteel, -0.78, 1.42, -0.02));
  root.add(meshBox(0.08, 0.08, 0.42, materials.darkSteel, 0.78, 1.42, -0.02));

  const steel = new MeshStandardMaterial({
    color: 0x8f99a3,
    metalness: 0.96,
    roughness: 0.22,
    envMapIntensity: 1.7,
  });

  const gongPivot = new Group();
  gongPivot.position.set(-0.26, 1.34, -0.14);
  root.add(gongPivot);
  addChain(gongPivot, materials, -0.05, -0.16);
  addChain(gongPivot, materials, 0.05, -0.16);
  const gong = new Mesh(new CylinderGeometry(0.17, 0.17, 0.02, 40), steel);
  gong.rotation.x = Math.PI / 2;
  gong.position.set(0, -0.36, 0);
  gong.castShadow = true;
  gongPivot.add(gong);
  const gongHole = new Mesh(new CylinderGeometry(0.016, 0.016, 0.024, 12), materials.darkSteel);
  gongHole.rotation.x = Math.PI / 2;
  gongHole.position.set(0, -0.22, 0);
  gongPivot.add(gongHole);

  const silhouettePivot = new Group();
  silhouettePivot.position.set(0.34, 1.34, -0.14);
  root.add(silhouettePivot);
  addChain(silhouettePivot, materials, 0, -0.12);
  const silhouette = createIpscSilhouette(steel);
  silhouette.position.set(0, -0.42, 0);
  silhouettePivot.add(silhouette);

  const extraPlates = new Group();
  extraPlates.visible = false;
  for (let i = 0; i < 3; i += 1) {
    const plate = new Mesh(new CylinderGeometry(0.075, 0.075, 0.016, 28), steel);
    plate.rotation.x = Math.PI / 2;
    plate.position.set(-0.58 + i * 0.2, 0.58, -0.08);
    plate.castShadow = true;
    extraPlates.add(plate);
    extraPlates.add(meshBox(0.012, 0.28, 0.012, materials.darkSteel, -0.58 + i * 0.2, 0.74, -0.08));
  }
  root.add(extraPlates);

  const sparks: Mesh[] = [];
  for (let i = 0; i < 18; i += 1) {
    const spark = new Mesh(
      new SphereGeometry(0.028, 8, 6),
      new MeshStandardMaterial({
        color: 0xffe08a,
        emissive: 0xff9a2a,
        emissiveIntensity: 3.2,
        metalness: 0.05,
        roughness: 0.25,
      }),
    );
    spark.visible = false;
    sparks.push(spark);
    root.add(spark);
  }

  const splashes: Mesh[] = [];
  for (let i = 0; i < 6; i += 1) {
    const splash = new Mesh(new CylinderGeometry(0.022, 0.022, 0.005, 12), materials.splash);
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
    gongPivot.rotation.x = Math.sin(t * 16) * 0.32 * (1 - t);
    silhouettePivot.rotation.x = Math.sin(t * 13) * 0.24 * (1 - t);

    sparks.forEach((spark, index) => {
      const a = (index / sparks.length) * Math.PI * 2;
      const dist = 0.05 + t * (0.22 + (index % 4) * 0.035);
      spark.position.set(-0.26 + Math.cos(a) * dist, 0.98 + Math.sin(a) * dist * 0.7, 0.04 + t * 0.1);
      spark.scale.setScalar(1.8 - t * 1.2);
      spark.visible = t < 0.82;
    });

    splashes.forEach((splash, index) => {
      const a = (index / splashes.length) * Math.PI * 2;
      splash.position.set(Math.cos(a) * 0.06, -0.36 + Math.sin(a) * 0.05, 0.014);
      splash.visible = t < 0.9;
    });

    const look = getCartridgeLook(caliberId);
    spent.forEach((brass, index) => {
      brass.geometry = createCaseMesh(look, materials, cache).geometry;
      brass.position.set(0.62 + t * (0.28 + index * 0.045), 0.78 - t * 0.5, 0.22 + index * 0.018);
      brass.rotation.set(0.6 + t * 2.2, t * 3.1, 0.4 + t);
      brass.visible = t > 0.04;
    });
    return true;
  };

  return { root, update };
}

function post(materials: BenchMaterials, x: number, y: number, z: number): Mesh {
  const item = new Mesh(new BoxGeometry(0.08, 1.44, 0.08), materials.timber);
  item.position.set(x, y, z);
  item.castShadow = true;
  return item;
}

function meshBox(
  w: number,
  h: number,
  d: number,
  material: MeshStandardMaterial,
  x: number,
  y: number,
  z: number,
): Mesh {
  const item = new Mesh(new BoxGeometry(w, h, d), material);
  item.position.set(x, y, z);
  item.castShadow = true;
  return item;
}

function addChain(parent: Group, materials: BenchMaterials, x: number, y: number): void {
  for (let i = 0; i < 5; i += 1) {
    const link = new Mesh(new CylinderGeometry(0.005, 0.005, 0.028, 8), materials.darkSteel);
    link.position.set(x, y - i * 0.03, 0);
    parent.add(link);
  }
}

function createIpscSilhouette(steel: MeshStandardMaterial): Group {
  const group = new Group();
  const shape = new Shape();
  shape.moveTo(-0.035, 0.2);
  shape.quadraticCurveTo(0, 0.26, 0.035, 0.2);
  shape.lineTo(0.05, 0.12);
  shape.lineTo(0.11, 0.1);
  shape.lineTo(0.1, 0.02);
  shape.lineTo(0.055, 0.0);
  shape.lineTo(0.05, -0.16);
  shape.lineTo(0.02, -0.18);
  shape.lineTo(0.012, -0.02);
  shape.lineTo(-0.012, -0.02);
  shape.lineTo(-0.02, -0.18);
  shape.lineTo(-0.05, -0.16);
  shape.lineTo(-0.055, 0.0);
  shape.lineTo(-0.1, 0.02);
  shape.lineTo(-0.11, 0.1);
  shape.lineTo(-0.05, 0.12);
  shape.closePath();
  const hole = new Path();
  hole.absarc(0, 0.08, 0.012, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const plate = new Mesh(
    new ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: false }),
    steel,
  );
  plate.position.z = -0.008;
  plate.castShadow = true;
  group.add(plate);
  return group;
}
