export interface HandleHit {
  x: number;
  y: number;
  r: number;
}

export interface RangeFlash {
  amount: number;
  rounds: number;
  startedAt: number;
}

export interface BenchScene {
  width: number;
  height: number;
  now: number;
  pressIndex: number;
  caliberId: string;
  supplies: number;
  loaded: number;
  running: boolean;
  phase: number;
  cashLabel: string;
  rateLabel: string;
  pressName: string;
  caliberName: string;
  rangeFlash: RangeFlash | null;
  reducedMotion: boolean;
}

export const SCENE_W = 1280;
export const SCENE_H = 760;
