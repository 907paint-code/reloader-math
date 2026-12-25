import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  SphereGeometry,
  TorusGeometry,
  type Material,
  type Object3D,
} from "three";
import { getCartridgeLook, getPressLook } from "../visual/profiles";
import { createCartridgeMesh, type CartridgeCache } from "./cartridge";
import { cartridgeMetrics } from "./cartridgeProfile";
import type { BenchMaterials } from "./materials";
import type { PressRig } from "./types";

type Cache = CartridgeCache;

function mesh(
  geometry: BoxGeometry | CylinderGeometry | SphereGeometry | TorusGeometry,
  material: Material,
  x = 0,
  y = 0,
  z = 0,
): Mesh {
  const item = new Mesh(geometry, material);
  item.position.set(x, y, z);
  item.castShadow = true;
  item.receiveShadow = true;
  return item;
}

function addDie(
  parent: Object3D,
  materials: BenchMaterials,
  x: number,
  y: number,
  z: number,
  tall = 0.13,
): void {
  parent.add(mesh(new CylinderGeometry(0.018, 0.02, tall, 18), materials.steel, x, y, z));
  const ring = mesh(new TorusGeometry(0.024, 0.006, 8, 18), materials.darkSteel, x, y - tall * 0.38, z);
  ring.rotation.x = Math.PI / 2;
  parent.add(ring);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    parent.add(
      mesh(
        new BoxGeometry(0.004, 0.012, 0.005),
        materials.steel,
        x + Math.cos(a) * 0.026,
        y - tall * 0.38,
        z + Math.sin(a) * 0.026,
      ),
    );
  }
}

function addHandle(parent: Group, materials: BenchMaterials, color: Material, length: number): Group {
  const handle = new Group();
  const lever = mesh(new CylinderGeometry(0.013, 0.015, length, 12), color, 0, 0, 0);
  lever.rotation.z = Math.PI / 2;
  lever.position.x = length / 2;
  handle.add(lever);
  handle.add(mesh(new SphereGeometry(0.032, 16, 12), materials.rubber, length + 0.02, 0, 0));
  parent.add(handle);
  return handle;
}

function placeStationCases(
  plate: Group,
  caliberId: string,
  stations: number,
  materials: BenchMaterials,
  cache: Cache,
  radius: number,
): Object3D[] {
  const cases: Object3D[] = [];
  for (let i = 0; i < stations; i += 1) {
    const finished = i >= Math.max(1, stations - 2);
    const round = createCartridgeMesh(caliberId, finished, materials, cache);
    const a = (i / stations) * Math.PI * 2 - Math.PI / 2;
    round.position.set(Math.cos(a) * radius, 0.014, Math.sin(a) * radius);
    plate.add(round);
    cases.push(round);
  }
  return cases;
}

export function createSingleStage(
  caliberId: string,
  materials: BenchMaterials,
  cache: Cache,
): PressRig {
  const root = new Group();
  const look = getCartridgeLook(caliberId);
  const metrics = cartridgeMetrics(look);

  root.add(mesh(new BoxGeometry(0.4, 0.035, 0.26), materials.greenIron, 0, 0.03, 0));
  root.add(mesh(new BoxGeometry(0.07, 0.5, 0.08), materials.greenIron, -0.15, 0.28, 0));
  root.add(mesh(new BoxGeometry(0.07, 0.5, 0.08), materials.greenIron, 0.15, 0.28, 0));
  root.add(mesh(new BoxGeometry(0.37, 0.07, 0.09), materials.greenIron, 0, 0.54, 0));

  const oFrame = mesh(new TorusGeometry(0.145, 0.032, 12, 28), materials.greenIron, 0, 0.34, 0.01);
  root.add(oFrame);

  addDie(root, materials, 0, 0.64, 0, 0.12);
  root.add(mesh(new CylinderGeometry(0.0045, 0.0045, 0.14, 8), materials.steel, 0, 0.74, 0));

  const ram = new Group();
  ram.position.set(0, 0.08, 0);
  ram.add(mesh(new CylinderGeometry(0.02, 0.022, 0.26, 16), materials.steel, 0, 0.1, 0));
  ram.add(mesh(new CylinderGeometry(0.034, 0.034, 0.016, 18), materials.brass, 0, 0.24, 0));
  const live = createCartridgeMesh(caliberId, false, materials, cache);
  live.position.y = 0.25;
  ram.add(live);
  root.add(ram);

  root.add(mesh(new BoxGeometry(0.02, 0.18, 0.02), materials.steel, 0.09, 0.14, 0.05));
  root.add(mesh(new BoxGeometry(0.02, 0.14, 0.02), materials.steel, 0.16, 0.09, 0.05));
  root.add(mesh(new CylinderGeometry(0.012, 0.012, 0.04, 10), materials.darkSteel, 0.16, 0.18, 0.05));

  const handle = addHandle(root, materials, materials.steel, 0.32);
  handle.position.set(0.18, 0.22, 0.06);

  return {
    root,
    ram,
    handle,
    shellplate: null,
    powderBar: null,
    powderFill: null,
    caseDrop: null,
    eject: live,
    led: null,
    driveArm: null,
    stationCases: [live],
    stations: 1,
    ramTravel: 0.13 + metrics.caseLen * 0.2,
    handleRest: -0.7,
    handlePull: 1.05,
  };
}

export function createDillon(
  pressIndex: number,
  caliberId: string,
  materials: BenchMaterials,
  cache: Cache,
): PressRig {
  const look = getPressLook(pressIndex);
  const cart = getCartridgeLook(caliberId);
  const metrics = cartridgeMetrics(cart);
  const heavy = look.stations >= 8;
  const root = new Group();
  const frame = heavy ? materials.dillonBlueDark : materials.dillonBlue;
  const plateR = heavy ? 0.155 : look.stations >= 5 ? 0.138 : 0.125;

  root.add(mesh(new BoxGeometry(heavy ? 0.5 : 0.44, 0.04, 0.3), frame, 0, 0.03, 0));
  root.add(mesh(new BoxGeometry(0.08, heavy ? 0.58 : 0.5, 0.1), frame, -0.17, heavy ? 0.32 : 0.28, -0.05));
  root.add(mesh(new BoxGeometry(0.08, heavy ? 0.58 : 0.5, 0.1), frame, 0.17, heavy ? 0.32 : 0.28, -0.05));
  root.add(
    mesh(
      new BoxGeometry(heavy ? 0.48 : 0.4, heavy ? 0.06 : 0.045, 0.14),
      frame,
      0,
      heavy ? 0.62 : 0.54,
      -0.02,
    ),
  );

  const dieCount = look.stations >= 8 ? 5 : look.stations >= 5 ? 4 : 3;
  for (let i = 0; i < dieCount; i += 1) {
    const dx = -0.12 + i * (heavy ? 0.055 : 0.06);
    addDie(root, materials, dx, heavy ? 0.72 : 0.64, -0.02, heavy ? 0.13 : 0.11);
  }
  if (look.swager) {
    root.add(mesh(new CylinderGeometry(0.014, 0.016, 0.07, 12), materials.brass, -0.19, 0.56, 0.03));
  }

  const ram = new Group();
  ram.position.set(0, 0.06, 0);
  ram.add(mesh(new CylinderGeometry(0.026, 0.028, 0.22, 16), materials.steel, 0, 0.08, 0));
  root.add(ram);

  const shellplate = new Group();
  shellplate.position.set(0, 0.22, 0.02);
  shellplate.add(mesh(new CylinderGeometry(plateR, plateR, 0.02, 36), materials.brass, 0, 0, 0));
  shellplate.add(mesh(new CylinderGeometry(0.02, 0.02, 0.028, 16), materials.darkSteel, 0, 0.004, 0));
  for (let i = 0; i < look.stations; i += 1) {
    const a = (i / look.stations) * Math.PI * 2 - Math.PI / 2;
    shellplate.add(
      mesh(
        new CylinderGeometry(0.014, 0.014, 0.022, 12),
        materials.darkSteel,
        Math.cos(a) * (plateR - 0.032),
        0.002,
        Math.sin(a) * (plateR - 0.032),
      ),
    );
  }
  const stationCases = placeStationCases(
    shellplate,
    caliberId,
    look.stations,
    materials,
    cache,
    plateR - 0.032,
  );
  ram.add(shellplate);

  const hopper = mesh(new CylinderGeometry(0.046, 0.048, 0.15, 22), materials.steel, 0.15, 0.72, -0.1);
  hopper.material = materials.hopper;
  root.add(hopper);
  const powderFill = mesh(new CylinderGeometry(0.038, 0.038, 0.1, 16), materials.powder, 0.15, 0.68, -0.1);
  root.add(powderFill);
  const powderBar = mesh(new BoxGeometry(0.08, 0.02, 0.034), materials.steel, 0.15, 0.62, -0.1);
  root.add(powderBar);

  const primerTube = mesh(new CylinderGeometry(0.014, 0.014, 0.2, 12), materials.steel, -0.2, 0.66, 0.03);
  primerTube.material = materials.hopper;
  root.add(primerTube);
  for (let i = 0; i < 7; i += 1) {
    root.add(mesh(new CylinderGeometry(0.006, 0.006, 0.0035, 10), materials.primer, -0.2, 0.58 + i * 0.02, 0.03));
  }

  let caseDrop: Object3D | null = null;
  if (look.casefeeder) {
    root.add(mesh(new CylinderGeometry(0.16, 0.1, 0.1, 26), materials.dillonBlue, 0, heavy ? 1.05 : 0.98, -0.08));
    root.add(mesh(new CylinderGeometry(0.11, 0.11, 0.024, 22), materials.dillonBlueDark, 0, heavy ? 1.11 : 1.04, -0.08));
    const tube = mesh(new CylinderGeometry(0.02, 0.02, 0.32, 12), materials.steel, 0.02, heavy ? 0.84 : 0.78, -0.02);
    tube.material = materials.hopper;
    root.add(tube);
    caseDrop = createCartridgeMesh(caliberId, false, materials, cache);
    caseDrop.position.set(0.02, heavy ? 0.9 : 0.84, -0.02);
    root.add(caseDrop);
  }

  const eject = createCartridgeMesh(caliberId, true, materials, cache);
  eject.position.set(plateR + 0.05, 0.24, 0.05);
  eject.visible = false;
  root.add(eject);

  const handle = addHandle(root, materials, materials.dillonBlue, heavy ? 0.34 : 0.3);
  handle.position.set(0.2, 0.24, 0.08);
  const roller = mesh(new CylinderGeometry(0.022, 0.022, 0.034, 12), materials.steel, 0.34, 0, 0);
  roller.rotation.x = Math.PI / 2;
  handle.add(roller);

  let led: Mesh | null = null;
  let driveArm: Object3D | null = null;
  if (look.autoDrive) {
    root.add(mesh(new BoxGeometry(0.14, 0.16, 0.12), materials.darkSteel, -0.3, 0.18, 0.1));
    led = mesh(new SphereGeometry(0.012, 12, 10), materials.ledOff, -0.34, 0.23, 0.165);
    root.add(led);
    driveArm = mesh(new BoxGeometry(0.18, 0.018, 0.018), materials.steel, -0.18, 0.2, 0.1);
    root.add(driveArm);
  }

  return {
    root,
    ram,
    handle,
    shellplate,
    powderBar,
    powderFill,
    caseDrop,
    eject,
    led,
    driveArm,
    stationCases,
    stations: look.stations,
    ramTravel: 0.1 + metrics.caseLen * 0.15,
    handleRest: -0.4,
    handlePull: 1.0,
  };
}

export function createPressRig(
  pressIndex: number,
  caliberId: string,
  materials: BenchMaterials,
  cache: Cache,
): PressRig {
  if (pressIndex <= 0) return createSingleStage(caliberId, materials, cache);
  return createDillon(pressIndex, caliberId, materials, cache);
}

export function animatePress(
  rig: PressRig,
  phase: number,
  supplies: number,
  running: boolean,
  reducedMotion: boolean,
): void {
  const stroke = reducedMotion ? (phase > 0.5 ? 1 : 0) : Math.sin(Math.min(1, Math.max(0, phase)) * Math.PI);
  const ramBase = rig.stations === 1 ? 0.08 : 0.06;
  rig.ram.position.y = ramBase + stroke * rig.ramTravel;
  rig.handle.rotation.z = rig.handleRest + stroke * rig.handlePull;

  if (rig.shellplate) {
    const indexT = reducedMotion ? 0 : Math.max(0, (phase - 0.52) / 0.4);
    rig.shellplate.rotation.y = Math.min(1, indexT) * ((Math.PI * 2) / rig.stations);
  }

  if (rig.powderBar) {
    rig.powderBar.position.x = 0.15 + stroke * 0.04;
  }
  if (rig.powderFill) {
    const fill = Math.max(0.12, Math.min(1, supplies / 90));
    rig.powderFill.scale.y = fill;
    rig.powderFill.position.y = 0.63 + 0.05 * fill;
  }
  if (rig.caseDrop) {
    const drop = reducedMotion ? 0 : (phase * 1.4) % 1;
    rig.caseDrop.position.y = 0.9 - drop * 0.26;
    rig.caseDrop.visible = true;
  }
  if (rig.eject && rig.stations > 1) {
    const flying = phase > 0.62;
    rig.eject.visible = flying;
    if (flying) {
      const t = (phase - 0.62) / 0.38;
      rig.eject.position.set(0.18 + t * 0.46, 0.26 + Math.sin(t * Math.PI) * 0.1 - t * 0.14, 0.08 + t * 0.2);
      rig.eject.rotation.z = t * 1.2;
    }
  }
  if (rig.driveArm) {
    rig.driveArm.rotation.z = running ? Math.sin(phase * Math.PI * 2) * 0.35 : 0;
  }
}
