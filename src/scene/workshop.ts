import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
} from "three";
import { getCartridgeLook } from "../visual/profiles";
import { getPressLook } from "../visual/profiles";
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
  const mesh = new Mesh(new BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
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
  const mesh = new Mesh(new CylinderGeometry(rTop, rBot, h, segments), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export interface WorkshopRig {
  root: Group;
  brassTray: Group;
  bulletTray: Group;
  primerTray: Group;
  catchBin: Group;
  powderStand: Group;
  refreshContents: (caliberId: string, supplies: number, loaded: number, pressIndex: number) => void;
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

  const apron = box(2.4, 0.16, 0.06, materials.wood, 0, -0.14, 0.62);
  root.add(apron);

  const mount = box(0.52, 0.016, 0.34, materials.blackMount, 0, 0.01, 0.04);
  root.add(mount);
  for (const [bx, bz] of [
    [-0.22, -0.1],
    [0.22, -0.1],
    [-0.22, 0.16],
    [0.22, 0.16],
  ] as const) {
    root.add(cyl(0.01, 0.01, 0.018, materials.steel, bx, 0.02, bz, 10));
  }

  // Pegboard tools
  const manual = box(0.12, 0.18, 0.018, materials.paper, -1.05, 1.18, -0.6);
  root.add(manual);
  const manualLabel = new Mesh(
    new PlaneGeometry(0.1, 0.05),
    new MeshStandardMaterial({ map: createLabelTexture("LOAD", "#6b2a22"), roughness: 0.8 }),
  );
  manualLabel.position.set(-1.05, 1.16, -0.589);
  root.add(manualLabel);

  const caliperBar = box(0.012, 0.2, 0.012, materials.steel, -0.82, 1.16, -0.6);
  root.add(caliperBar);
  root.add(box(0.07, 0.01, 0.01, materials.steel, -0.79, 1.24, -0.6));
  root.add(box(0.06, 0.01, 0.01, materials.steel, -0.795, 1.08, -0.6));
  root.add(box(0.04, 0.018, 0.016, materials.darkSteel, -0.82, 1.16, -0.6));

  const dieBoxes: Array<[number, string, number]> = [
    [-0.58, "#1f4f8a", 0x1f4f8a],
    [-0.4, "#2f5a40", 0x2f5a40],
    [-0.22, "#7a3b1d", 0x7a3b1d],
  ];
  const dieNames = ["9mm", ".223", ".45"];
  dieBoxes.forEach(([x, , color], index) => {
    const mat = new MeshStandardMaterial({ color, metalness: 0.08, roughness: 0.7 });
    root.add(box(0.14, 0.09, 0.04, mat, x, 1.22, -0.6));
    const label = new Mesh(
      new PlaneGeometry(0.12, 0.05),
      new MeshStandardMaterial({
        map: createLabelTexture(dieNames[index] ?? "", `#${color.toString(16).padStart(6, "0")}`),
        roughness: 0.75,
      }),
    );
    label.position.set(x, 1.22, -0.578);
    root.add(label);
  });

  const jugA = cyl(0.045, 0.05, 0.16, materials.steel, 0.78, 1.18, -0.58, 18);
  root.add(jugA);
  const jugALabel = new Mesh(
    new PlaneGeometry(0.07, 0.04),
    new MeshStandardMaterial({ map: createLabelTexture("CFE", "#3d6b3a"), roughness: 0.7 }),
  );
  jugALabel.position.set(0.78, 1.18, -0.528);
  root.add(jugALabel);

  const jugB = cyl(0.04, 0.045, 0.14, materials.steel, 0.94, 1.16, -0.58, 18);
  root.add(jugB);
  const jugBLabel = new Mesh(
    new PlaneGeometry(0.065, 0.038),
    new MeshStandardMaterial({ map: createLabelTexture("H4350", "#8a3b22"), roughness: 0.7 }),
  );
  jugBLabel.position.set(0.94, 1.16, -0.532);
  root.add(jugBLabel);

  const sleeve = box(0.05, 0.14, 0.03, materials.paper, 1.12, 1.16, -0.6);
  sleeve.material = new MeshStandardMaterial({ color: 0xece7dc, roughness: 0.8 });
  root.add(sleeve);
  for (let i = 0; i < 5; i += 1) {
    const primer = createPrimerMesh(materials);
    primer.rotation.x = Math.PI / 2;
    primer.position.set(1.12, 1.22 - i * 0.022, -0.582);
    root.add(primer);
  }

  const shelfCan = box(0.2, 0.12, 0.12, materials.olive, -0.95, 0.78, -0.52);
  root.add(shelfCan);
  const brassCan = box(0.22, 0.12, 0.12, materials.wood, 0.98, 0.78, -0.52);
  root.add(brassCan);

  const brassTray = new Group();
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
  catchBin.position.set(0.7, 0.0, 0.32);
  root.add(catchBin);

  const powderStand = new Group();
  powderStand.position.set(0.42, 0, -0.18);
  root.add(powderStand);

  const contents = new Group();
  root.add(contents);

  const refreshContents = (
    caliberId: string,
    supplies: number,
    loaded: number,
    pressIndex: number,
  ) => {
    while (contents.children.length > 0) {
      const child = contents.children[0];
      contents.remove(child);
    }
    while (catchBin.children.length > 0) {
      catchBin.remove(catchBin.children[0]);
    }
    while (powderStand.children.length > 0) {
      powderStand.remove(powderStand.children[0]);
    }

    const look = getCartridgeLook(caliberId);
    const metrics = cartridgeMetrics(look);
    const press = getPressLook(pressIndex);

    const brassN = pileCount(supplies, 16);
    for (let i = 0; i < brassN; i += 1) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const piece = createCaseMesh(look, materials, cache);
      piece.position.set(-0.13 + col * 0.085, 0.042, -0.07 + row * 0.06);
      piece.rotation.z = (col - 1.5) * 0.05;
      piece.rotation.x = 0.08;
      brassTray.add(piece);
      contents.attach(piece);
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
      contents.attach(bullet);
    }

    const primerN = pileCount(supplies, 8);
    for (let i = 0; i < primerN; i += 1) {
      const primer = createPrimerMesh(materials);
      primer.position.set(-0.05 + (i % 4) * 0.032, 0.028, -0.03 + Math.floor(i / 4) * 0.032);
      primerTray.add(primer);
      contents.attach(primer);
    }

    if (press.catchStyle === "can") {
      catchBin.add(box(0.34, 0.2, 0.22, materials.olive, 0, 0.1, 0));
      catchBin.add(box(0.3, 0.02, 0.18, materials.darkSteel, 0, 0.21, 0));
    } else if (press.catchStyle === "bin") {
      const bin = box(0.34, 0.16, 0.24, materials.dillonBlue, 0, 0.08, 0);
      bin.rotation.z = -0.18;
      catchBin.add(bin);
    } else {
      catchBin.add(box(0.36, 0.03, 0.24, materials.wood, 0, 0.015, 0));
      catchBin.add(box(0.32, 0.02, 0.2, materials.rubber, 0, 0.03, 0));
    }

    const fill = pileCount(loaded, press.catchStyle === "can" ? 18 : 14);
    for (let i = 0; i < fill; i += 1) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const round = createCartridgeMesh(caliberId, true, materials, cache);
      round.position.set(-0.1 + col * 0.07, 0.05 + metrics.caseLen * 0.05, -0.05 + row * 0.05);
      round.rotation.z = (col - 1.5) * 0.12;
      round.rotation.x = 0.2;
      catchBin.add(round);
    }

    if (pressIndex === 0) {
      powderStand.add(cyl(0.045, 0.05, 0.12, materials.steel, 0, 0.06, 0));
      const hopper = cyl(0.038, 0.038, 0.1, materials.steel, 0, 0.16, 0);
      hopper.material = materials.hopper;
      powderStand.add(hopper);
      const fillH = 0.08 * Math.max(0.12, Math.min(1, supplies / 80));
      const powder = cyl(0.032, 0.032, fillH, materials.powder, 0, 0.12 + fillH / 2, 0);
      powderStand.add(powder);
    }
  };

  return { root, brassTray, bulletTray, primerTray, catchBin, powderStand, refreshContents };
}
