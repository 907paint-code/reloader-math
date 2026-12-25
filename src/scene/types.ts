import type { RangeFlash } from "../visual/scene";

export type CameraMode = "bench" | "closeup";

export interface SceneInput {
  pressIndex: number;
  caliberId: string;
  supplies: number;
  loaded: number;
  running: boolean;
  phase: number;
  rangeFlash: RangeFlash | null;
  reducedMotion: boolean;
  cameraMode: CameraMode;
  pointerX: number;
  pointerY: number;
}

export interface PressRig {
  root: import("three").Group;
  ram: import("three").Object3D;
  handle: import("three").Object3D;
  shellplate: import("three").Object3D | null;
  powderBar: import("three").Object3D | null;
  powderFill: import("three").Object3D | null;
  caseDrop: import("three").Object3D | null;
  eject: import("three").Object3D | null;
  led: import("three").Mesh | null;
  driveArm: import("three").Object3D | null;
  stationCases: import("three").Object3D[];
  stations: number;
  ramTravel: number;
  handleRest: number;
  handlePull: number;
}
