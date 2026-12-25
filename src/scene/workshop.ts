import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
} from "three";
import { CALIBERS } from "../data/calibers";
import { getCartridgeLook, getPressLook } from "../visual/profiles";
import {
  createBulletMesh,
  createCartridgeMesh,
  createCaseMesh,
  createPrimerMesh,
  pileCount,
  type CartridgeCache,
} from "./cartridge";
import { cartridgeMetrics } from "./cartridgeProfile";
import type { BenchMaterials } from "./materials";
import { createLabelTexture } from "./textures";
import type { SceneAccessories } from "./types";

type Cache = CartridgeCache;

function box(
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
  item.receiveShadow = true;
  return item;
}

function cyl(
  rTop: number,
  rBot: number,
  h: number,
  material: MeshStandardMaterial,
  x: number,
  y: number,
  z: number,
  segments = 20,
): Mesh {
  const item = new Mesh(new CylinderGeometry(rTop, rBot, h, segments), material);
  item.position.set(x, y, z);
  item.castShadow = true;
  item.receiveShadow = true;
  return item;
}

function label(text: string, bg: string, w: number, h: number, x: number, y: number, z: number): Mesh {
  const item = new Mesh(
    new PlaneGeometry(w, h),
    new MeshStandardMaterial({ map: createLabelTexture(text, bg), roughness: 0.7 }),
  );
  item.position.set(x, y, z);
  return item;
}

function openContainer(
  w: number,
  h: number,
  d: number,
  wall: number,
  material: MeshStandardMaterial,
): Group {
  const group = new Group();
  group.add(box(w, wall, d, material, 0, wall / 2, 0));
  group.add(box(w, h, wall, material, 0, h / 2, d / 2 - wall / 2));
  group.add(box(w, h, wall, material, 0, h / 2, -d / 2 + wall / 2));
  group.add(box(wall, h, d, material, -w / 2 + wall / 2, h / 2, 0));
  group.add(box(wall, h, d, material, w / 2 - wall / 2, h / 2, 0));
  return group;
}

export interface WorkshopRig {
  root: Group;
  brassTray: Group;
  catchBin: Group;
  refreshContents: (
    caliberId: string,
    supplies: number,
    loaded: number,
    pressIndex: number,
    ownedCalibers: string[],
    accessories: SceneAccessories,
  ) => void;
  update: (now: number, reducedMotion: boolean) => void;
}

export function createWorkshop(materials: BenchMaterials, cache: Cache): WorkshopRig {
  const root = new Group();

  const wall = new Mesh(new PlaneGeometry(3.4, 1.8), materials.pegboard);
  wall.position.set(0, 0.95, -0.62);
  wall.receiveShadow = true;
  root.add(wall);

  const backWall = box(3.6, 1.9, 0.06, materials.darkSteel, 0, 0.95, -0.66);
  backWall.castShadow = false;
  root.add(backWall);

  const bench = new Mesh(new BoxGeometry(2.4, 0.08, 1.15), materials.wood);
  bench.position.set(0, -0.04, 0.08);
  bench.receiveShadow = true;
  bench.castShadow = true;
  root.add(bench);
  root.add(box(2.4, 0.16, 0.06, materials.wood, 0, -0.14, 0.62));

  const mount = box(0.52, 0.016, 0.34, materials.blackMount, 0, 0.01, 0.04);
  root.add(mount);
  for (const [bx, bz] of [
    [-0.22, -0.1],
    [0.22, -0.1],
    [-0.22, 0.16],
    [0.22, 0.16],
  ] as const) {
    root.add(cyl(0.01, 0.01, 0.018, materials.steel, bx, 0.02, bz, 6));
  }

  root.add(box(1.7, 0.03, 0.16, materials.wood, 0.05, 1.08, -0.54));
  root.add(box(0.03, 0.16, 0.03, materials.timber, -0.78, 1.0, -0.54));
  root.add(box(0.03, 0.16, 0.03, materials.timber, 0.88, 1.0, -0.54));

  const jugSpecs: Array<[number, MeshStandardMaterial, string, string]> = [
    [0.42, materials.jugGreen, "CFE223", "#2d5a34"],
    [0.58, materials.jugRed, "H4350", "#8a2424"],
    [0.74, materials.jugBlack, "TITEGROUP", "#1c1c1c"],
  ];
  for (const [x, mat, name, bg] of jugSpecs) {
    root.add(cyl(0.038, 0.042, 0.14, mat, x, 1.18, -0.52, 16));
    root.add(cyl(0.016, 0.016, 0.03, materials.darkSteel, x, 1.265, -0.52, 10));
    root.add(label(name, bg, 0.07, 0.03, x, 1.18, -0.476));
  }

  root.add(box(0.12, 0.16, 0.02, materials.paper, -0.62, 1.18, -0.52));
  root.add(label("MANUAL", "#6b2a22", 0.1, 0.04, -0.62, 1.18, -0.508));

  root.add(box(0.08, 0.05, 0.04, materials.paper, 0.9, 1.14, -0.52));
  root.add(label("PRIMERS", "#ece7dc", 0.07, 0.025, 0.9, 1.14, -0.498));
  root.add(box(0.08, 0.05, 0.04, materials.paper, 1.0, 1.14, -0.52));

  root.add(cyl(0.006, 0.006, 0.04, materials.steel, -0.92, 1.28, -0.58, 8));
  root.add(box(0.012, 0.2, 0.012, materials.steel, -0.92, 1.16, -0.58));
  root.add(box(0.07, 0.01, 0.01, materials.steel, -0.89, 1.24, -0.58));
  root.add(box(0.06, 0.01, 0.01, materials.steel, -0.895, 1.08, -0.58));
  root.add(box(0.04, 0.018, 0.016, materials.darkSteel, -0.92, 1.16, -0.58));

  const scale = new Group();
  scale.position.set(-0.95, 0, -0.18);
  scale.add(box(0.16, 0.03, 0.12, materials.darkSteel, 0, 0.02, 0));
  scale.add(cyl(0.05, 0.05, 0.012, materials.steel, 0, 0.042, 0, 18));
  scale.add(label("0.00", "#0d1a12", 0.08, 0.03, 0, 0.03, 0.062));
  root.add(scale);

  const brassTray = new Group();
  brassTray.userData.pick = "brass";
  brassTray.position.set(-0.72, 0.0, 0.34);
  root.add(brassTray);
  brassTray.add(box(0.42, 0.03, 0.26, materials.wood, 0, 0.015, 0));
  brassTray.add(box(0.38, 0.02, 0.22, materials.rubber, 0, 0.03, 0));

  const bulletTray = new Group();
  bulletTray.position.set(-0.28, 0.0, 0.4);
  root.add(bulletTray);
  bulletTray.add(box(0.3, 0.028, 0.2, materials.wood, 0, 0.014, 0));
  bulletTray.add(box(0.26, 0.018, 0.16, materials.rubber, 0, 0.028, 0));

  const primerTray = new Group();
  primerTray.position.set(0.02, 0.0, 0.44);
  root.add(primerTray);
  primerTray.add(box(0.18, 0.024, 0.14, materials.darkSteel, 0, 0.012, 0));

  const catchBin = new Group();
  catchBin.userData.pick = "shoot";
  catchBin.position.set(0.72, 0.0, 0.34);
  root.add(catchBin);

  const powderStand = new Group();
  powderStand.position.set(0.42, 0, -0.18);
  root.add(powderStand);

  const shop = new Group();
  root.add(shop);
  let tumblerRig: Group | null = null;
  const brassBits: Mesh[] = [];
  const contents = new Group();
  root.add(contents);

  const dieColors = ["#1f4f8a", "#2f5a40", "#7a3b1d", "#3d4a32", "#5a3a1d", "#4a2a5a", "#2a3a4a"];

  const refreshContents = (
    caliberId: string,
    supplies: number,
    loaded: number,
    pressIndex: number,
    ownedCalibers: string[],
    accessories: SceneAccessories,
  ) => {
    while (contents.children.length > 0) contents.remove(contents.children[0]);
    for (const tray of [brassTray, bulletTray, primerTray]) {
      for (let i = tray.children.length - 1; i >= 0; i -= 1) {
        const child = tray.children[i];
        if (child instanceof Mesh && child.geometry instanceof BoxGeometry) continue;
        tray.remove(child);
      }
    }
    while (catchBin.children.length > 0) catchBin.remove(catchBin.children[0]);
    while (powderStand.children.length > 0) powderStand.remove(powderStand.children[0]);
    while (shop.children.length > 0) shop.remove(shop.children[0]);
    tumblerRig = null;
    brassBits.length = 0;

    const look = getCartridgeLook(caliberId);
    const metrics = cartridgeMetrics(look);
    const press = getPressLook(pressIndex);

    ownedCalibers.forEach((id, index) => {
      const caliber = CALIBERS.find((entry) => entry.id === id);
      const x = -0.42 + index * 0.13;
      const color = dieColors[index % dieColors.length] ?? "#1f4f8a";
      const mat = new MeshStandardMaterial({
        color: Number.parseInt(color.slice(1), 16),
        metalness: 0.08,
        roughness: 0.7,
      });
      shop.add(box(0.12, 0.08, 0.04, mat, x, 1.15, -0.52));
      shop.add(label(caliber?.shortName ?? id, color, 0.1, 0.03, x, 1.15, -0.498));
    });

    if (accessories.tumbler) {
      const tumbler = new Group();
      tumbler.position.set(-0.92, 0, -0.22);
      tumbler.add(box(0.18, 0.035, 0.14, materials.darkSteel, 0, 0.02, 0));
      const bowl = cyl(0.075, 0.07, 0.11, materials.olive, 0, 0.09, 0, 20);
      tumbler.add(bowl);
      tumbler.add(cyl(0.078, 0.078, 0.012, materials.steel, 0, 0.15, 0, 20));
      for (let i = 0; i < 7; i += 1) {
        const bit = createCaseMesh(look, materials, cache);
        bit.scale.setScalar(0.55);
        bit.position.set(-0.03 + (i % 3) * 0.028, 0.12, -0.02 + Math.floor(i / 3) * 0.024);
        bit.rotation.z = 0.4;
        tumbler.add(bit);
        brassBits.push(bit);
      }
      shop.add(tumbler);
      tumblerRig = tumbler;
    }
    if (accessories.bulkRack) {
      shop.add(box(0.28, 0.18, 0.14, materials.timber, 1.02, 0.1, -0.26));
      shop.add(cyl(0.04, 0.044, 0.13, materials.jugBlack, 0.92, 1.18, -0.5, 14));
      shop.add(cyl(0.04, 0.044, 0.13, materials.jugRed, 1.08, 1.18, -0.5, 14));
      shop.add(label("BULK", "#1c1c1c", 0.08, 0.028, 1.0, 1.18, -0.452));
      shop.add(box(0.1, 0.07, 0.08, materials.jugGreen, 0.94, 0.24, -0.26));
      shop.add(box(0.1, 0.07, 0.08, materials.paper, 1.08, 0.24, -0.26));
      shop.add(label("POWDER", "#1c1c1c", 0.09, 0.024, 0.94, 0.24, -0.216));
    }

    const brassN = pileCount(supplies, 16);
    for (let i = 0; i < brassN; i += 1) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const piece = createCaseMesh(look, materials, cache);
      piece.position.set(-0.13 + col * 0.085, 0.042, -0.07 + row * 0.06);
      piece.rotation.z = (col - 1.5) * 0.05;
      piece.rotation.x = 0.08;
      brassTray.add(piece);
    }

    const bulletN = pileCount(supplies, 12);
    for (let i = 0; i < bulletN; i += 1) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const bullet = createBulletMesh(look, materials, cache);
      bullet.position.set(-0.09 + col * 0.06, 0.038, -0.04 + row * 0.05);
      bullet.rotation.x = -0.35;
      bullet.rotation.z = 0.15;
      bulletTray.add(bullet);
    }

    const primerN = pileCount(supplies, 8);
    for (let i = 0; i < primerN; i += 1) {
      const primer = createPrimerMesh(materials);
      primer.position.set(-0.05 + (i % 4) * 0.032, 0.028, -0.03 + Math.floor(i / 4) * 0.032);
      primerTray.add(primer);
    }

    const binW = 0.42;
    const binH = press.catchStyle === "can" ? 0.22 : 0.18;
    const binD = 0.3;
    const wall = 0.016;
    if (press.catchStyle === "can") {
      catchBin.add(openContainer(binW, binH, binD, wall, materials.olive));
    } else if (press.catchStyle === "bin") {
      catchBin.add(openContainer(binW, binH, binD, wall, materials.dillonBlue));
    } else {
      catchBin.add(box(0.36, 0.03, 0.24, materials.wood, 0, 0.015, 0));
      catchBin.add(box(0.32, 0.02, 0.2, materials.rubber, 0, 0.03, 0));
    }

    const fill = pileCount(loaded, press.catchStyle === "can" ? 16 : 12);
    const tray = press.catchStyle === "tray";
    const innerHalfW = binW / 2 - wall - 0.012;
    const innerHalfD = binD / 2 - wall - 0.012;
    for (let i = 0; i < fill; i += 1) {
      const round = createCartridgeMesh(caliberId, true, materials, cache);
      if (tray) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        round.position.set(-0.07 + col * 0.07, 0.05, -0.05 + row * 0.05);
        round.rotation.z = (col - 1) * 0.12;
        round.rotation.x = 0.2;
        catchBin.add(round);
        continue;
      }
      const cols = 3;
      const col = i % cols;
      const row = Math.floor(i / cols);
      const layer = Math.floor(row / 3);
      const rowInLayer = row % 3;
      const headX = -Math.min(innerHalfW - 0.03, metrics.overallLen * 0.46);
      const x = headX + col * 0.012;
      const z = -0.08 + rowInLayer * 0.06;
      const y = wall + metrics.caseRadius + 0.008 + layer * (metrics.caseRadius * 2.1);
      round.position.set(x, y, Math.max(-innerHalfD + 0.035, Math.min(innerHalfD - 0.035, z)));
      round.rotation.z = -Math.PI / 2;
      round.rotation.y = (col - 1) * 0.05;
      catchBin.add(round);
    }

    if (pressIndex === 0) {
      powderStand.add(cyl(0.045, 0.05, 0.12, materials.steel, 0, 0.06, 0));
      const hopper = new Mesh(new CylinderGeometry(0.04, 0.04, 0.12, 22, 1, true), materials.hopper);
      hopper.position.set(0, 0.17, 0);
      powderStand.add(hopper);
      const fillH = 0.08 * Math.max(0.12, Math.min(1, supplies / 80));
      powderStand.add(cyl(0.032, 0.032, fillH, materials.powder, 0, 0.12 + fillH / 2, 0));
    }
  };

  const update = (now: number, reducedMotion: boolean) => {
    if (!tumblerRig) return;
    const shake = reducedMotion ? 0 : Math.sin(now * 0.04) * 0.004;
    tumblerRig.position.y = shake;
    tumblerRig.rotation.z = reducedMotion ? 0 : Math.sin(now * 0.05) * 0.03;
    brassBits.forEach((bit, index) => {
      bit.position.y = 0.12 + (reducedMotion ? 0 : Math.sin(now * 0.06 + index) * 0.006);
    });
  };

  return { root, brassTray, catchBin, refreshContents, update };
}
