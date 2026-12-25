import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  Path,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Material,
  type Object3D,
  MeshStandardMaterial,
  PlaneGeometry,
} from "three";
import { getCartridgeLook, getPressLook } from "../visual/profiles";
import { createCartridgeMesh, type CartridgeCache } from "./cartridge";
import { cartridgeMetrics } from "./cartridgeProfile";
import type { BenchMaterials } from "./materials";
import { createLabelTexture } from "./textures";
import type { PressRig } from "./types";

type Cache = CartridgeCache;

function mesh(
  geometry:
    | BoxGeometry
    | CylinderGeometry
    | SphereGeometry
    | TorusGeometry
    | ExtrudeGeometry
    | TubeGeometry
    | PlaneGeometry,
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

function hexBolt(materials: BenchMaterials, x: number, y: number, z: number): Mesh {
  return mesh(new CylinderGeometry(0.012, 0.012, 0.016, 6), materials.steel, x, y, z);
}

function addDie(
  parent: Object3D,
  materials: BenchMaterials,
  x: number,
  y: number,
  z: number,
  tall = 0.13,
): void {
  parent.add(mesh(new CylinderGeometry(0.018, 0.02, tall, 20), materials.steel, x, y, z));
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

function addCurvedHandle(
  parent: Group,
  materials: BenchMaterials,
  color: Material,
  raised = false,
): Group {
  const handle = new Group();
  const curve = raised
    ? new CatmullRomCurve3([
        new Vector3(0, 0, 0),
        new Vector3(0.1, 0.03, 0.01),
        new Vector3(0.2, 0.04, 0.02),
        new Vector3(0.3, 0.02, 0.02),
      ])
    : new CatmullRomCurve3([
        new Vector3(0, 0, 0),
        new Vector3(0.12, -0.02, 0.01),
        new Vector3(0.24, -0.08, 0.02),
        new Vector3(0.32, -0.16, 0.02),
      ]);
  handle.add(mesh(new TubeGeometry(curve, 24, 0.016, 12, false), color));
  handle.add(
    mesh(
      new SphereGeometry(0.034, 16, 12),
      materials.rubber,
      raised ? 0.32 : 0.34,
      raised ? 0.01 : -0.18,
      0.02,
    ),
  );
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

function createOFrame(materials: BenchMaterials): Mesh {
  const shape = new Shape();
  shape.absellipse(0, 0, 0.155, 0.255, 0, Math.PI * 2, false, 0);
  const hole = new Path();
  hole.absellipse(0, 0.015, 0.092, 0.168, 0, Math.PI * 2, true, 0);
  shape.holes.push(hole);
  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geometry.translate(0, 0, -0.035);
  return mesh(geometry, materials.greenIron, 0, 0.32, 0);
}

export function createSingleStage(
  caliberId: string,
  materials: BenchMaterials,
  cache: Cache,
): PressRig {
  const root = new Group();
  root.userData.pick = "stroke";
  const look = getCartridgeLook(caliberId);
  const metrics = cartridgeMetrics(look);

  root.add(mesh(new BoxGeometry(0.42, 0.028, 0.28), materials.greenIron, 0, 0.02, 0));
  root.add(hexBolt(materials, -0.16, 0.038, -0.1));
  root.add(hexBolt(materials, 0.16, 0.038, -0.1));
  root.add(hexBolt(materials, -0.16, 0.038, 0.1));
  root.add(hexBolt(materials, 0.16, 0.038, 0.1));

  root.add(createOFrame(materials));
  root.add(mesh(new CylinderGeometry(0.048, 0.052, 0.05, 20), materials.greenIron, 0, 0.56, 0));
  root.add(mesh(new CylinderGeometry(0.04, 0.046, 0.04, 18), materials.greenIron, 0, 0.1, 0));

  addDie(root, materials, 0, 0.66, 0, 0.12);
  root.add(mesh(new CylinderGeometry(0.0045, 0.0045, 0.14, 8), materials.steel, 0, 0.76, 0));

  const ram = new Group();
  ram.position.set(0, 0.08, 0);
  ram.add(mesh(new CylinderGeometry(0.02, 0.022, 0.26, 16), materials.steel, 0, 0.1, 0));
  ram.add(mesh(new CylinderGeometry(0.034, 0.034, 0.016, 18), materials.brass, 0, 0.24, 0));
  const live = createCartridgeMesh(caliberId, false, materials, cache);
  live.position.y = 0.25;
  ram.add(live);
  root.add(ram);

  const linkage = new Group();
  linkage.add(mesh(new BoxGeometry(0.018, 0.16, 0.016), materials.steel, 0.07, 0.12, 0.05));
  linkage.add(mesh(new BoxGeometry(0.12, 0.016, 0.016), materials.steel, 0.13, 0.05, 0.05));
  linkage.add(mesh(new CylinderGeometry(0.012, 0.012, 0.03, 10), materials.darkSteel, 0.18, 0.08, 0.05));
  root.add(linkage);

  const handle = addCurvedHandle(root, materials, materials.steel, true);
  handle.position.set(0.17, 0.33, 0.06);

  return {
    root,
    ram,
    handle,
    shellplate: null,
    powderBar: null,
    powderFill: null,
    powderReturn: null,
    caseDrop: null,
    eject: live,
    led: null,
    driveArm: null,
    readout: null,
    stationCases: [live],
    stations: 1,
    ramTravel: 0.13 + metrics.caseLen * 0.2,
    handleRest: 0.62,
    handlePull: -0.82,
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
  root.userData.pick = "stroke";
  const frame = heavy ? materials.dillonBlueDark : materials.dillonBlue;
  const plateR = heavy ? 0.155 : look.stations >= 5 ? 0.138 : 0.125;

  root.add(mesh(new BoxGeometry(heavy ? 0.5 : 0.44, 0.04, 0.3), frame, 0, 0.03, 0));
  root.add(hexBolt(materials, -0.18, 0.055, -0.1));
  root.add(hexBolt(materials, 0.18, 0.055, -0.1));
  root.add(hexBolt(materials, -0.18, 0.055, 0.1));
  root.add(hexBolt(materials, 0.18, 0.055, 0.1));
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

  const powderX = 0.15;
  const powderZ = -0.02;
  const toolY = heavy ? 0.62 : 0.54;
  root.add(mesh(new CylinderGeometry(0.02, 0.022, 0.1, 16), materials.aluminum, powderX, toolY + 0.08, powderZ));
  root.add(mesh(new CylinderGeometry(0.028, 0.028, 0.018, 16), materials.aluminum, powderX, toolY + 0.14, powderZ));
  root.add(mesh(new CylinderGeometry(0.005, 0.005, 0.16, 8), materials.steel, powderX + 0.04, toolY + 0.16, powderZ));
  const hopper = mesh(
    new CylinderGeometry(0.048, 0.05, 0.16, 28, 1, true),
    materials.steel,
    powderX,
    toolY + 0.24,
    powderZ,
  );
  hopper.material = materials.hopper;
  hopper.castShadow = false;
  root.add(hopper);
  const hopperRim = mesh(new TorusGeometry(0.049, 0.004, 8, 24), materials.aluminum, powderX, toolY + 0.32, powderZ);
  hopperRim.rotation.x = Math.PI / 2;
  root.add(hopperRim);
  const powderFill = mesh(new CylinderGeometry(0.038, 0.038, 0.1, 18), materials.powder, powderX, toolY + 0.2, powderZ);
  root.add(powderFill);
  const powderBar = mesh(new BoxGeometry(0.09, 0.018, 0.038), materials.aluminum, powderX, toolY + 0.12, powderZ);
  root.add(powderBar);
  const powderReturn = mesh(new CylinderGeometry(0.005, 0.005, 0.11, 8), materials.steel, powderX + 0.055, toolY + 0.16, powderZ);
  root.add(powderReturn);

  const primerX = -0.23;
  const primerZ = 0.08;
  root.add(mesh(new BoxGeometry(0.05, 0.08, 0.04), materials.darkSteel, -0.19, 0.5, primerZ));
  root.add(mesh(new BoxGeometry(0.07, 0.018, 0.036), materials.steel, primerX + 0.02, 0.54, primerZ));
  root.add(hexBolt(materials, -0.19, 0.52, primerZ + 0.024));
  const primerTube = mesh(new CylinderGeometry(0.015, 0.015, 0.24, 16, 1, true), materials.steel, primerX, 0.66, primerZ);
  primerTube.material = materials.hopper;
  primerTube.castShadow = false;
  root.add(primerTube);
  root.add(mesh(new CylinderGeometry(0.017, 0.017, 0.02, 14), materials.primerTip, primerX, 0.79, primerZ));
  for (let i = 0; i < 8; i += 1) {
    root.add(mesh(new CylinderGeometry(0.0065, 0.0065, 0.004, 10), materials.primer, primerX, 0.56 + i * 0.02, primerZ));
  }

  let caseDrop: Object3D | null = null;
  if (look.casefeeder) {
    const bowlY = heavy ? 1.04 : 0.97;
    root.add(mesh(new CylinderGeometry(0.018, 0.02, bowlY - 0.22, 12), materials.steel, 0.22, (bowlY + 0.22) / 2, -0.16));
    root.add(mesh(new BoxGeometry(0.06, 0.03, 0.05), materials.darkSteel, 0.2, 0.28, -0.14));
    root.add(hexBolt(materials, 0.2, 0.3, -0.11));
    root.add(mesh(new BoxGeometry(0.18, 0.02, 0.03), materials.steel, 0.13, bowlY - 0.02, -0.14));
    root.add(mesh(new CylinderGeometry(0.17, 0.1, 0.11, 28), materials.dillonBlue, 0.06, bowlY, -0.12));
    root.add(mesh(new CylinderGeometry(0.12, 0.12, 0.024, 22), materials.dillonBlueDark, 0.06, bowlY + 0.06, -0.12));
    const tube = mesh(new CylinderGeometry(0.018, 0.018, bowlY - 0.42, 12, 1, true), materials.steel, 0.05, (bowlY + 0.34) / 2, -0.04);
    tube.material = materials.hopper;
    tube.castShadow = false;
    root.add(tube);
    root.add(mesh(new BoxGeometry(0.05, 0.02, 0.04), materials.aluminum, 0.04, 0.34, 0.0));
    caseDrop = createCartridgeMesh(caliberId, false, materials, cache);
    caseDrop.position.set(0.05, bowlY - 0.12, -0.04);
    root.add(caseDrop);
  }

  const chute = mesh(new BoxGeometry(0.34, 0.01, 0.055), materials.aluminum, 0.36, 0.18, 0.16);
  chute.rotation.z = -0.42;
  chute.rotation.y = 0.28;
  root.add(chute);
  root.add(mesh(new BoxGeometry(0.34, 0.03, 0.008), materials.aluminum, 0.36, 0.2, 0.188));
  root.add(mesh(new BoxGeometry(0.34, 0.03, 0.008), materials.aluminum, 0.36, 0.2, 0.132));

  const eject = createCartridgeMesh(caliberId, true, materials, cache);
  eject.position.set(plateR + 0.05, 0.24, 0.05);
  eject.visible = false;
  root.add(eject);

  const handle = addCurvedHandle(root, materials, materials.dillonBlue);
  handle.position.set(0.2, 0.26, 0.08);
  const roller = mesh(new CylinderGeometry(0.022, 0.022, 0.034, 12), materials.steel, 0.34, -0.16, 0.02);
  roller.rotation.x = Math.PI / 2;
  handle.add(roller);

  let led: Mesh | null = null;
  let driveArm: Object3D | null = null;
  let readout: Mesh | null = null;
  if (look.autoDrive) {
    root.add(mesh(new BoxGeometry(0.17, 0.22, 0.12), materials.aluminum, -0.33, 0.2, 0.1));
    for (let i = 0; i < 5; i += 1) {
      root.add(mesh(new BoxGeometry(0.15, 0.007, 0.01), materials.darkSteel, -0.33, 0.12 + i * 0.016, 0.162));
    }
    led = mesh(new SphereGeometry(0.009, 12, 10), materials.ledOff, -0.398, 0.298, 0.165);
    root.add(led);
    root.add(mesh(new CylinderGeometry(0.013, 0.013, 0.014, 14), materials.estop, -0.248, 0.298, 0.165));
    readout = mesh(
      new PlaneGeometry(0.092, 0.03),
      new MeshStandardMaterial({
        map: createLabelTexture("45 RDS/S", "#0d1a12", "#7dcea0"),
        emissive: 0x14301c,
        emissiveIntensity: 0.85,
        roughness: 0.35,
      }),
      -0.323,
      0.262,
      0.163,
    );
    root.add(readout);
    root.add(mesh(new CylinderGeometry(0.018, 0.018, 0.03, 12), materials.darkSteel, -0.22, 0.16, 0.08));
    root.add(mesh(new BoxGeometry(0.03, 0.04, 0.02), materials.steel, -0.2, 0.16, 0.08));
    const crank = new Group();
    crank.add(mesh(new CylinderGeometry(0.01, 0.01, 0.14, 10), materials.steel, 0.07, 0, 0));
    crank.children[0].rotation.z = Math.PI / 2;
    crank.add(mesh(new SphereGeometry(0.016, 10, 8), materials.darkSteel, 0.14, 0, 0));
    crank.position.set(-0.2, 0.16, 0.08);
    root.add(crank);
    driveArm = crank;
  }

  return {
    root,
    ram,
    handle,
    shellplate,
    powderBar,
    powderFill,
    powderReturn,
    caseDrop,
    eject,
    led,
    driveArm,
    readout,
    stationCases,
    stations: look.stations,
    ramTravel: 0.1 + metrics.caseLen * 0.15,
    handleRest: -0.2,
    handlePull: 0.7,
  };
}

export function createCamdex(
  pressIndex: number,
  caliberId: string,
  materials: BenchMaterials,
  cache: Cache,
): PressRig {
  const look = getPressLook(pressIndex);
  const cart = getCartridgeLook(caliberId);
  const metrics = cartridgeMetrics(cart);
  const evo = look.stations >= 12;
  const root = new Group();
  root.userData.pick = "stroke";
  const frame = materials.darkSteel;
  const accent = evo ? materials.estop : materials.copper;
  const plateR = evo ? 0.175 : 0.162;

  root.add(mesh(new BoxGeometry(0.56, 0.05, 0.34), frame, 0, 0.03, 0));
  root.add(mesh(new BoxGeometry(0.1, 0.62, 0.12), frame, -0.2, 0.34, -0.04));
  root.add(mesh(new BoxGeometry(0.1, 0.62, 0.12), frame, 0.2, 0.34, -0.04));
  root.add(mesh(new BoxGeometry(0.54, 0.07, 0.16), accent, 0, 0.66, -0.02));
  root.add(mesh(new BoxGeometry(0.5, 0.04, 0.28), materials.aluminum, 0, 0.08, 0.02));

  for (let i = 0; i < 6; i += 1) {
    addDie(root, materials, -0.15 + i * 0.055, 0.76, -0.02, 0.14);
  }

  const ram = new Group();
  ram.position.set(0, 0.06, 0);
  ram.add(mesh(new CylinderGeometry(0.03, 0.032, 0.24, 16), materials.steel, 0, 0.09, 0));
  root.add(ram);

  const shellplate = new Group();
  shellplate.position.set(0, 0.24, 0.02);
  shellplate.add(mesh(new CylinderGeometry(plateR, plateR, 0.022, 40), materials.brass, 0, 0, 0));
  shellplate.add(mesh(new CylinderGeometry(0.024, 0.024, 0.03, 16), accent, 0, 0.004, 0));
  for (let i = 0; i < look.stations; i += 1) {
    const a = (i / look.stations) * Math.PI * 2 - Math.PI / 2;
    shellplate.add(
      mesh(
        new CylinderGeometry(0.013, 0.013, 0.022, 12),
        materials.darkSteel,
        Math.cos(a) * (plateR - 0.034),
        0.002,
        Math.sin(a) * (plateR - 0.034),
      ),
    );
  }
  const stationCases = placeStationCases(shellplate, caliberId, look.stations, materials, cache, plateR - 0.034);
  ram.add(shellplate);

  const hopper = mesh(new CylinderGeometry(0.055, 0.058, 0.18, 28, 1, true), materials.steel, 0.16, 0.92, -0.04);
  hopper.material = materials.hopper;
  hopper.castShadow = false;
  root.add(hopper);
  const powderFill = mesh(new CylinderGeometry(0.042, 0.042, 0.11, 18), materials.powder, 0.16, 0.88, -0.04);
  root.add(powderFill);
  const powderBar = mesh(new BoxGeometry(0.1, 0.018, 0.04), materials.aluminum, 0.16, 0.74, -0.04);
  root.add(powderBar);
  const powderReturn = mesh(new CylinderGeometry(0.005, 0.005, 0.12, 8), materials.steel, 0.22, 0.8, -0.04);
  root.add(powderReturn);

  root.add(mesh(new CylinderGeometry(0.19, 0.11, 0.12, 28), accent, 0.02, 1.12, -0.12));
  root.add(mesh(new CylinderGeometry(0.13, 0.13, 0.024, 22), frame, 0.02, 1.19, -0.12));
  const caseDrop = createCartridgeMesh(caliberId, false, materials, cache);
  caseDrop.position.set(0.04, 0.98, -0.04);
  root.add(caseDrop);

  const chute = mesh(new BoxGeometry(0.36, 0.012, 0.06), materials.aluminum, 0.38, 0.18, 0.16);
  chute.rotation.z = -0.42;
  chute.rotation.y = 0.28;
  root.add(chute);

  const eject = createCartridgeMesh(caliberId, true, materials, cache);
  eject.position.set(plateR + 0.05, 0.26, 0.05);
  eject.visible = false;
  root.add(eject);

  const handle = addCurvedHandle(root, materials, accent);
  handle.position.set(0.22, 0.28, 0.08);

  root.add(mesh(new BoxGeometry(0.18, 0.24, 0.12), materials.aluminum, -0.36, 0.22, 0.1));
  const led = mesh(new SphereGeometry(0.009, 12, 10), materials.ledOff, -0.428, 0.318, 0.165);
  root.add(led);
  root.add(mesh(new CylinderGeometry(0.013, 0.013, 0.014, 14), materials.estop, -0.278, 0.318, 0.165));
  const rate = evo ? "110 RDS/S" : "72 RDS/S";
  const readout = mesh(
    new PlaneGeometry(0.1, 0.03),
    new MeshStandardMaterial({
      map: createLabelTexture(rate, "#0d1a12", "#7dcea0"),
      emissive: 0x14301c,
      emissiveIntensity: 0.85,
      roughness: 0.35,
    }),
    -0.353,
    0.28,
    0.163,
  );
  root.add(readout);
  const crank = new Group();
  crank.add(mesh(new CylinderGeometry(0.01, 0.01, 0.14, 10), materials.steel, 0.07, 0, 0));
  crank.children[0].rotation.z = Math.PI / 2;
  crank.add(mesh(new SphereGeometry(0.016, 10, 8), materials.darkSteel, 0.14, 0, 0));
  crank.position.set(-0.22, 0.16, 0.08);
  root.add(crank);

  return {
    root,
    ram,
    handle,
    shellplate,
    powderBar,
    powderFill,
    powderReturn,
    caseDrop,
    eject,
    led,
    driveArm: crank,
    readout,
    stationCases,
    stations: look.stations,
    ramTravel: 0.1 + metrics.caseLen * 0.15,
    handleRest: -0.2,
    handlePull: 0.7,
  };
}

export function createPressRig(
  pressIndex: number,
  caliberId: string,
  materials: BenchMaterials,
  cache: Cache,
): PressRig {
  if (pressIndex <= 0) return createSingleStage(caliberId, materials, cache);
  if (getPressLook(pressIndex).family === "camdex") {
    return createCamdex(pressIndex, caliberId, materials, cache);
  }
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
    rig.powderBar.position.x = 0.15 + stroke * 0.035;
  }
  if (rig.powderReturn) {
    rig.powderReturn.position.y = (rig.stations >= 8 ? 0.78 : 0.7) + stroke * 0.02;
  }
  if (rig.powderFill) {
    const fill = Math.max(0.12, Math.min(1, supplies / 90));
    const base = rig.stations >= 8 ? 0.82 : 0.74;
    rig.powderFill.scale.y = fill;
    rig.powderFill.position.y = base + 0.05 * fill;
  }
  if (rig.caseDrop) {
    const drop = reducedMotion ? 0 : (phase * 1.4) % 1;
    const top = rig.stations >= 8 ? 0.92 : 0.85;
    rig.caseDrop.position.y = top - drop * 0.42;
    rig.caseDrop.visible = true;
  }
  if (rig.eject && rig.stations > 1) {
    const flying = phase > 0.58;
    rig.eject.visible = flying;
    if (flying) {
      const t = Math.min(1, (phase - 0.58) / 0.4);
      const slide = t * t;
      rig.eject.position.set(0.2 + slide * 0.5, 0.28 - slide * 0.2, 0.1 + slide * 0.22);
      rig.eject.rotation.z = -Math.PI / 2;
      rig.eject.rotation.x = 0.08;
      rig.eject.rotation.y = 0.28;
    }
  }
  if (rig.driveArm) {
    rig.driveArm.rotation.z = running ? Math.sin(phase * Math.PI * 2) * 0.45 : 0.1;
  }
}
