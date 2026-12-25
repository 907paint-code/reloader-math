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
  root.position.set(6.6, 0, 0);

  const sky = new Mesh(
    new PlaneGeometry(12, 5.2),
    new MeshBasicMaterial({ map: createSkyTexture(), depthWrite: false }),
  );
  sky.position.set(0, 2.05, -2.55);
  root.add(sky);

  const ridge = new Mesh(new PlaneGeometry(11.2, 1.7), new MeshBasicMaterial({
    map: createRidgeTexture(),
    transparent: true,
    depthWrite: false,
  }));
  ridge.position.set(0, 1.92, -2.28);
  root.add(ridge);

  const spruceDark = new MeshStandardMaterial({ color: 0x1a3324, roughness: 0.88, metalness: 0.02 });
  const spruceMid = new MeshStandardMaterial({ color: 0x2a4d34, roughness: 0.86, metalness: 0.02 });
  const spruceLite = new MeshStandardMaterial({ color: 0x3a5f40, roughness: 0.84, metalness: 0.02 });
  const spruceMats = [spruceDark, spruceMid, spruceLite];
  const clusters: Array<[number, number, number, number]> = [
    [-2.62, 1.18, -1.5, 0.82],
    [-2.4, 1.22, -1.64, 0.54],
    [-2.18, 1.16, -1.46, 0.68],
    [-1.48, 1.24, -1.66, 0.9],
    [-1.26, 1.14, -1.5, 0.5],
    [-1.04, 1.2, -1.58, 0.72],
    [-0.22, 1.26, -1.7, 0.94],
    [0.02, 1.15, -1.46, 0.58],
    [0.78, 1.22, -1.6, 0.84],
    [1.02, 1.17, -1.48, 0.6],
    [1.24, 1.25, -1.68, 0.76],
    [1.98, 1.16, -1.5, 0.66],
    [2.22, 1.21, -1.62, 0.88],
    [2.48, 1.14, -1.44, 0.48],
    [2.78, 1.19, -1.56, 0.7],
  ];
  clusters.forEach(([x, y, z, height], index) => {
    root.add(createSpruce(x, y, z, height, spruceMats[index % 3] ?? spruceMid));
  });

  const berm = new Mesh(new BoxGeometry(8.2, 1.38, 0.95), materials.dirt);
  berm.position.set(0, 0.54, -0.88);
  berm.receiveShadow = true;
  root.add(berm);
  const bermFace = new Mesh(new BoxGeometry(8.2, 0.92, 0.22), materials.dirt);
  bermFace.position.set(0, 0.4, -0.42);
  bermFace.rotation.x = -0.35;
  root.add(bermFace);

  const ground = new Mesh(new BoxGeometry(8.4, 0.06, 3.1), materials.dirt);
  ground.position.set(0, -0.03, 0.28);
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
  addChain(silhouettePivot, materials, -0.07, -0.12);
  addChain(silhouettePivot, materials, 0.07, -0.12);
  const silhouette = createIpscSilhouette(steel);
  silhouette.position.set(0, -0.46, 0);
  silhouettePivot.add(silhouette);

  const extraPlates = new Group();
  extraPlates.visible = false;
  for (let i = 0; i < 3; i += 1) {
    const plate = new Mesh(new CylinderGeometry(i === 2 ? 0.055 : 0.075, i === 2 ? 0.055 : 0.075, 0.016, 28), steel);
    plate.rotation.x = Math.PI / 2;
    plate.position.set(-0.62 + i * 0.2, i === 2 ? 0.5 : 0.58, -0.08);
    extraPlates.add(plate);
    extraPlates.add(mesh(new BoxGeometry(0.01, 0.22, 0.01), materials.darkSteel, -0.62 + i * 0.2, i === 2 ? 0.64 : 0.72, -0.08));
  }
  root.add(extraPlates);

  const sparks: Mesh[] = [];
  for (let i = 0; i < 14; i += 1) {
    const spark = new Mesh(
      new BoxGeometry(0.007, 0.007, 0.07),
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
  const silhouetteSplashes: Mesh[] = [];
  for (let i = 0; i < 3; i += 1) {
    const splash = new Mesh(new CylinderGeometry(0.012, 0.014, 0.003, 8), lead);
    splash.rotation.x = Math.PI / 2;
    splash.position.set(-0.03 + i * 0.03, -0.48 + i * 0.035, 0.014);
    splash.visible = false;
    silhouetteSplashes.push(splash);
    silhouettePivot.add(splash);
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
      silhouetteSplashes.forEach((splash) => {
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
      spark.visible = age < 3200;
    });

    splashes.forEach((splash, index) => {
      const a = (index / splashes.length) * Math.PI * 2;
      splash.position.set(Math.cos(a) * 0.045, -0.36 + Math.sin(a) * 0.035, 0.013);
      splash.visible = t < 0.92;
    });
    silhouetteSplashes.forEach((splash) => {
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

  pistol.add(mesh(new BoxGeometry(0.092, 0.048, 0.28), materials.darkSteel, 0.0, -0.198, -0.46));
  pistol.add(mesh(new BoxGeometry(0.07, 0.018, 0.22), materials.steel, 0.0, -0.168, -0.44));
  pistol.add(mesh(new BoxGeometry(0.014, 0.028, 0.012), materials.steel, -0.022, -0.148, -0.34));
  pistol.add(mesh(new BoxGeometry(0.014, 0.028, 0.012), materials.steel, 0.022, -0.148, -0.34));
  pistol.add(mesh(new BoxGeometry(0.03, 0.01, 0.012), materials.darkSteel, 0.0, -0.158, -0.34));
  pistol.add(mesh(new BoxGeometry(0.012, 0.03, 0.012), materials.steel, 0.0, -0.146, -0.59));
  const fiber = new Mesh(
    new SphereGeometry(0.009, 10, 8),
    new MeshBasicMaterial({ color: 0x3dff7a }),
  );
  fiber.position.set(0.0, -0.128, -0.59);
  pistol.add(fiber);
  const pistolFlash = new Mesh(
    new SphereGeometry(0.034, 8, 6),
    new MeshBasicMaterial({ color: 0xffc46a, transparent: true, opacity: 0.92 }),
  );
  pistolFlash.position.set(0.0, -0.19, -0.62);
  pistol.add(pistolFlash);

  rifle.add(mesh(new CylinderGeometry(0.018, 0.022, 0.42, 12), materials.darkSteel, 0.0, -0.2, -0.52));
  rifle.children[0].rotation.x = Math.PI / 2;
  rifle.add(mesh(new BoxGeometry(0.07, 0.022, 0.24), materials.darkSteel, 0.0, -0.168, -0.38));
  rifle.add(mesh(new BoxGeometry(0.05, 0.04, 0.055), materials.darkSteel, 0.0, -0.142, -0.36));
  rifle.add(mesh(new BoxGeometry(0.036, 0.028, 0.012), materials.steel, 0.0, -0.142, -0.332));
  const optic = new Mesh(new SphereGeometry(0.01, 10, 8), new MeshBasicMaterial({ color: 0xff3b3b }));
  optic.position.set(0.0, -0.142, -0.324);
  rifle.add(optic);
  rifle.add(mesh(new BoxGeometry(0.01, 0.036, 0.012), materials.steel, 0.0, -0.15, -0.72));
  const rifleFlash = pistolFlash.clone();
  rifleFlash.position.set(0.0, -0.195, -0.76);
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
    fiber.material.color.set(caliberId === "45acp" ? 0xff3b3b : 0x3dff7a);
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
  shape.moveTo(-0.046, 0.2);
  shape.lineTo(0.046, 0.2);
  shape.lineTo(0.046, 0.15);
  shape.lineTo(0.145, 0.138);
  shape.lineTo(0.138, 0.02);
  shape.lineTo(0.078, -0.01);
  shape.lineTo(0.062, -0.28);
  shape.lineTo(-0.062, -0.28);
  shape.lineTo(-0.078, -0.01);
  shape.lineTo(-0.138, 0.02);
  shape.lineTo(-0.145, 0.138);
  shape.lineTo(-0.046, 0.15);
  shape.closePath();
  const plate = new Mesh(new ExtrudeGeometry(shape, { depth: 0.018, bevelEnabled: false }), steel);
  plate.position.z = -0.009;
  plate.castShadow = true;
  group.add(plate);
  const neck = new Mesh(new BoxGeometry(0.05, 0.04, 0.018), steel);
  neck.position.set(0, 0.214, 0);
  group.add(neck);
  const head = new Mesh(new CylinderGeometry(0.048, 0.05, 0.018, 16), steel);
  head.rotation.x = Math.PI / 2;
  head.scale.set(1, 1, 1.12);
  head.position.set(0, 0.268, 0);
  head.castShadow = true;
  group.add(head);
  return group;
}

function createSpruce(
  x: number,
  y: number,
  z: number,
  height: number,
  material: MeshStandardMaterial,
): Group {
  const tree = new Group();
  tree.position.set(x, y, z);
  const trunk = new Mesh(new CylinderGeometry(0.012, 0.016, height * 0.28, 6), material);
  trunk.position.y = -height * 0.28;
  tree.add(trunk);
  for (let i = 0; i < 3; i += 1) {
    const cone = new Mesh(new ConeGeometry(height * (0.22 - i * 0.045), height * 0.34, 7), material);
    cone.position.y = -height * 0.08 + i * height * 0.2;
    tree.add(cone);
  }
  return tree;
}

function createSkyTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable for sky");
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, "#6f97b8");
  gradient.addColorStop(0.38, "#9eb6c4");
  gradient.addColorStop(0.72, "#c9c2a8");
  gradient.addColorStop(1, "#d4c4a2");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 16, 256);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function createRidgeTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable for ridge");
  ctx.clearRect(0, 0, 1024, 256);

  const drawRange = (color: string, peaks: Array<[number, number]>) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(0, peaks[0]?.[1] ?? 180);
    for (let i = 0; i < peaks.length; i += 1) {
      const [x, y] = peaks[i] ?? [0, 180];
      const prev = peaks[i - 1];
      if (prev) {
        const midX = (prev[0] + x) / 2;
        ctx.quadraticCurveTo(midX, Math.max(prev[1], y) + 18, x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.lineTo(1024, 256);
    ctx.closePath();
    ctx.fill();
  };

  drawRange("#6d7d8a", [
    [0, 168], [90, 128], [180, 150], [280, 108], [390, 142], [500, 96],
    [620, 136], [740, 112], [860, 148], [960, 118], [1024, 140],
  ]);
  drawRange("#4d5d6a", [
    [0, 188], [70, 142], [140, 170], [230, 118], [310, 156], [400, 102],
    [490, 148], [580, 110], [680, 160], [770, 124], [870, 166], [960, 130], [1024, 154],
  ]);

  ctx.fillStyle = "#e8eef3";
  const caps: Array<[number, number, number]> = [
    [230, 118, 28],
    [400, 102, 34],
    [580, 110, 30],
    [770, 124, 26],
    [960, 130, 22],
  ];
  for (const [x, y, w] of caps) {
    ctx.beginPath();
    ctx.moveTo(x - w, y + 22);
    ctx.quadraticCurveTo(x - w * 0.3, y + 8, x, y);
    ctx.quadraticCurveTo(x + w * 0.35, y + 10, x + w, y + 22);
    ctx.closePath();
    ctx.fill();
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
