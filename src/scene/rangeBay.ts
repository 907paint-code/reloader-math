import {
  BoxGeometry,
  CanvasTexture,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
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

export interface RangeMuzzle {
  root: Group;
  update: (
    visible: boolean,
    flash: RangeFlash | null,
    now: number,
    caliberId: string,
    reducedMotion: boolean,
  ) => void;
}

export function createRangeBay(materials: BenchMaterials, cache: Cache): RangeBay {
  const root = new Group();
  root.position.set(4.4, 0, 0);

  const sky = new Mesh(
    new PlaneGeometry(8, 4.2),
    new MeshBasicMaterial({ map: createSkyTexture(), depthWrite: false }),
  );
  sky.position.set(0, 1.7, -2.4);
  root.add(sky);

  const ridge = new Mesh(new PlaneGeometry(7.2, 1.1), new MeshBasicMaterial({
    map: createRidgeTexture(),
    transparent: true,
    depthWrite: false,
  }));
  ridge.position.set(0, 1.15, -2.15);
  root.add(ridge);

  for (let i = 0; i < 16; i += 1) {
    const side = i < 8 ? -1 : 1;
    const tree = new Mesh(new ConeGeometry(0.09 + (i % 3) * 0.02, 0.42 + (i % 4) * 0.06, 7), materials.olive);
    tree.position.set(side * (1.15 + (i % 8) * 0.12), 1.05, -1.35 - (i % 2) * 0.1);
    root.add(tree);
  }
  for (let i = 0; i < 9; i += 1) {
    const tree = new Mesh(new ConeGeometry(0.1, 0.5, 7), materials.olive);
    tree.position.set(-1.2 + i * 0.3, 1.28, -1.7);
    root.add(tree);
  }

  const berm = new Mesh(new BoxGeometry(2.8, 1.35, 0.85), materials.dirt);
  berm.position.set(0, 0.55, -0.85);
  berm.receiveShadow = true;
  root.add(berm);
  const bermFace = new Mesh(new BoxGeometry(2.8, 0.9, 0.2), materials.dirt);
  bermFace.position.set(0, 0.42, -0.42);
  bermFace.rotation.x = -0.35;
  root.add(bermFace);

  const ground = new Mesh(new BoxGeometry(3.2, 0.06, 2.4), materials.dirt);
  ground.position.set(0, -0.03, 0.2);
  ground.receiveShadow = true;
  root.add(ground);

  root.add(post(materials, -0.78, 0.72, -0.18));
  root.add(post(materials, 0.78, 0.72, -0.18));
  const beam = new Mesh(new BoxGeometry(1.7, 0.07, 0.09), materials.timber);
  beam.position.set(0, 1.42, -0.18);
  beam.castShadow = true;
  root.add(beam);

  const steel = new MeshStandardMaterial({
    color: 0xd8dee4,
    metalness: 0.9,
    roughness: 0.28,
    envMapIntensity: 1.1,
  });
  const lead = new MeshStandardMaterial({
    color: 0x3a3d40,
    metalness: 0.35,
    roughness: 0.72,
  });

  const gongPivot = new Group();
  gongPivot.position.set(-0.28, 1.34, -0.14);
  root.add(gongPivot);
  addChain(gongPivot, materials, -0.055, -0.16);
  addChain(gongPivot, materials, 0.055, -0.16);
  const gong = new Mesh(new CylinderGeometry(0.17, 0.17, 0.02, 40), steel);
  gong.rotation.x = Math.PI / 2;
  gong.position.set(0, -0.36, 0);
  gong.castShadow = true;
  gongPivot.add(gong);

  const silhouettePivot = new Group();
  silhouettePivot.position.set(0.36, 1.34, -0.14);
  root.add(silhouettePivot);
  addChain(silhouettePivot, materials, -0.04, -0.14);
  addChain(silhouettePivot, materials, 0.04, -0.14);
  const silhouette = createIpscSilhouette(steel);
  silhouette.position.set(0, -0.4, 0);
  silhouettePivot.add(silhouette);

  const extraPlates = new Group();
  extraPlates.visible = false;
  for (let i = 0; i < 3; i += 1) {
    const plate = new Mesh(new CylinderGeometry(0.075, 0.075, 0.016, 28), steel);
    plate.rotation.x = Math.PI / 2;
    plate.position.set(-0.58 + i * 0.2, 0.58, -0.08);
    extraPlates.add(plate);
  }
  root.add(extraPlates);

  const sparks: Mesh[] = [];
  for (let i = 0; i < 14; i += 1) {
    const spark = new Mesh(
      new BoxGeometry(0.004, 0.004, 0.045),
      new MeshStandardMaterial({
        color: 0xffb347,
        emissive: 0xff8a1a,
        emissiveIntensity: 2.8,
        metalness: 0.05,
        roughness: 0.3,
      }),
    );
    spark.visible = false;
    sparks.push(spark);
    root.add(spark);
  }

  const splashes: Mesh[] = [];
  for (let i = 0; i < 5; i += 1) {
    const splash = new Mesh(new CylinderGeometry(0.016 + (i % 2) * 0.006, 0.018, 0.003, 10), lead);
    splash.rotation.x = Math.PI / 2;
    splash.visible = false;
    splashes.push(splash);
    gongPivot.add(splash);
  }

  const spent: Mesh[] = [];
  const brassSeed = [0.12, 0.41, 0.73, 0.28, 0.9, 0.55, 0.18, 0.66];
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
    silhouettePivot.rotation.x = Math.sin(t * 13) * 0.2 * (1 - t);

    sparks.forEach((spark, index) => {
      const a = (index / sparks.length) * Math.PI * 2 + 0.3;
      const dist = 0.03 + Math.min(1, age / 280) * (0.1 + (index % 3) * 0.025);
      spark.position.set(-0.28 + Math.cos(a) * dist, 0.98 + Math.sin(a) * dist * 0.55, 0.02);
      spark.lookAt(-0.28, 0.98, 0.02);
      spark.scale.set(1, 1, 0.6 + (1 - Math.min(1, age / 280)) * 1.4);
      spark.visible = age < 2800;
    });

    splashes.forEach((splash, index) => {
      const a = (index / splashes.length) * Math.PI * 2;
      splash.position.set(Math.cos(a) * 0.045, -0.36 + Math.sin(a) * 0.035, 0.013);
      splash.visible = t < 0.92;
    });

    const look = getCartridgeLook(caliberId);
    spent.forEach((brass, index) => {
      brass.geometry = createCaseMesh(look, materials, cache).geometry;
      const seed = brassSeed[index] ?? 0.5;
      const flight = Math.max(0, Math.min(1, (age - index * 40) / 1600));
      const arc = Math.sin(flight * Math.PI);
      brass.position.set(
        0.42 + flight * (0.35 + seed * 0.28),
        0.72 + arc * (0.18 + seed * 0.12) - flight * 0.42,
        0.18 + seed * 0.16,
      );
      brass.rotation.set(flight * (4 + seed * 3), flight * (5 + index), seed * 2 + flight * 3);
      brass.visible = flight > 0.02;
    });
    return true;
  };

  return { root, update };
}

export function createRangeMuzzle(materials: BenchMaterials): RangeMuzzle {
  const root = new Group();
  root.visible = false;
  const pistol = new Group();
  const rifle = new Group();
  root.add(pistol);
  root.add(rifle);

  pistol.add(mesh(new BoxGeometry(0.062, 0.034, 0.17), materials.darkSteel, 0.0, -0.175, -0.5));
  pistol.add(mesh(new BoxGeometry(0.012, 0.022, 0.012), materials.steel, 0.0, -0.15, -0.585));
  const pistolFlash = new Mesh(
    new SphereGeometry(0.028, 8, 6),
    new MeshBasicMaterial({ color: 0xffc46a, transparent: true, opacity: 0.92 }),
  );
  pistolFlash.position.set(0.0, -0.17, -0.6);
  pistol.add(pistolFlash);

  rifle.add(mesh(new CylinderGeometry(0.015, 0.017, 0.28, 10), materials.darkSteel, 0.0, -0.175, -0.52));
  rifle.children[0].rotation.x = Math.PI / 2;
  rifle.add(mesh(new BoxGeometry(0.042, 0.03, 0.12), materials.olive, 0.0, -0.175, -0.4));
  rifle.add(mesh(new BoxGeometry(0.01, 0.022, 0.012), materials.steel, 0.0, -0.15, -0.66));
  const rifleFlash = pistolFlash.clone();
  rifleFlash.position.set(0.0, -0.175, -0.7);
  rifle.add(rifleFlash);

  const update = (
    visible: boolean,
    flash: RangeFlash | null,
    now: number,
    caliberId: string,
    reducedMotion: boolean,
  ) => {
    root.visible = visible;
    const pistolCal = caliberId === "9mm" || caliberId === "45acp";
    pistol.visible = pistolCal;
    rifle.visible = !pistolCal;
    const age = flash ? now - flash.startedAt : 9999;
    const kick = !reducedMotion && age < 140 ? (1 - age / 140) * 0.018 : 0;
    root.position.set(0.03, 0.01 + kick, 0.03 + kick * 0.4);
    const flashOn = age < 90;
    pistolFlash.visible = flashOn && pistolCal;
    rifleFlash.visible = flashOn && !pistolCal;
  };

  return { root, update };
}

function mesh(geometry: BoxGeometry | CylinderGeometry, material: MeshStandardMaterial, x: number, y: number, z: number): Mesh {
  const item = new Mesh(geometry, material);
  item.position.set(x, y, z);
  return item;
}

function post(materials: BenchMaterials, x: number, y: number, z: number): Mesh {
  const item = new Mesh(new BoxGeometry(0.08, 1.44, 0.08), materials.timber);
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
  shape.moveTo(-0.028, 0.2);
  shape.lineTo(0.028, 0.2);
  shape.lineTo(0.028, 0.145);
  shape.lineTo(0.078, 0.13);
  shape.lineTo(0.07, 0.02);
  shape.lineTo(0.042, -0.01);
  shape.lineTo(0.034, -0.2);
  shape.lineTo(-0.034, -0.2);
  shape.lineTo(-0.042, -0.01);
  shape.lineTo(-0.07, 0.02);
  shape.lineTo(-0.078, 0.13);
  shape.lineTo(-0.028, 0.145);
  shape.closePath();
  const plate = new Mesh(new ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: false }), steel);
  plate.position.z = -0.008;
  plate.castShadow = true;
  group.add(plate);
  const head = new Mesh(new BoxGeometry(0.056, 0.07, 0.016), steel);
  head.position.set(0, 0.235, 0);
  head.castShadow = true;
  group.add(head);
  return group;
}

function createSkyTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable for sky");
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, "#6f8eae");
  gradient.addColorStop(0.45, "#c5b08a");
  gradient.addColorStop(1, "#d7c4a0");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 16, 256);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function createRidgeTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable for ridge");
  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = "#4d5c68";
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(0, 78);
  ctx.lineTo(70, 42);
  ctx.lineTo(130, 70);
  ctx.lineTo(210, 28);
  ctx.lineTo(290, 64);
  ctx.lineTo(360, 36);
  ctx.lineTo(440, 72);
  ctx.lineTo(512, 50);
  ctx.lineTo(512, 128);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#d9e2ea";
  ctx.beginPath();
  ctx.moveTo(190, 40);
  ctx.lineTo(210, 28);
  ctx.lineTo(232, 46);
  ctx.closePath();
  ctx.fill();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
