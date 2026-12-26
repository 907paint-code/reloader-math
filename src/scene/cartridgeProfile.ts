import { Vector2 } from "three";
import type { CartridgeLook } from "../visual/profiles";

/** Visual scale: real millimetres enlarged so cartridges read clearly on the bench. */
export const CARTRIDGE_MM = 0.00305;

export interface CartridgeMetrics {
  caseLen: number;
  caseRadius: number;
  neckRadius: number;
  rimRadius: number;
  rimHeight: number;
  shoulderY: number;
  bulletLen: number;
  bulletRadius: number;
  overallLen: number;
}

export function cartridgeMetrics(look: CartridgeLook): CartridgeMetrics {
  const caseLen = look.caseLen * CARTRIDGE_MM;
  const caseRadius = (look.caseWidth * CARTRIDGE_MM) / 2;
  const neckRadius = (look.neckWidth * CARTRIDGE_MM) / 2;
  const rimRadius = caseRadius * (look.kind === "pistol" ? 1.02 : 1.06);
  const rimHeight = Math.max(0.0016, caseLen * 0.035);
  const shoulderY = look.kind === "rifle" ? caseLen * look.shoulder : caseLen * 0.92;
  const bulletLen = look.bulletLen * CARTRIDGE_MM;
  const bulletRadius = neckRadius * 0.98;
  return {
    caseLen,
    caseRadius,
    neckRadius,
    rimRadius,
    rimHeight,
    shoulderY,
    bulletLen,
    bulletRadius,
    overallLen: caseLen + bulletLen * 0.78,
  };
}

export function caseLathePoints(look: CartridgeLook): Vector2[] {
  const m = cartridgeMetrics(look);
  const wall = Math.max(0.0007, m.caseRadius * 0.12);
  const mouthInner = Math.max(0.0006, m.neckRadius - wall);
  const points: Vector2[] = [
    new Vector2(0.00015, 0),
    new Vector2(m.rimRadius, 0),
    new Vector2(m.rimRadius, m.rimHeight),
    new Vector2(m.caseRadius, m.rimHeight),
  ];

  if (look.kind === "pistol") {
    points.push(new Vector2(m.caseRadius, m.caseLen * 0.96));
    points.push(new Vector2(m.neckRadius, m.caseLen));
  } else {
    points.push(new Vector2(m.caseRadius, m.shoulderY));
    points.push(new Vector2(m.neckRadius * 1.04, m.shoulderY + m.caseLen * 0.08));
    points.push(new Vector2(m.neckRadius, m.caseLen));
  }

  points.push(new Vector2(mouthInner, m.caseLen));
  points.push(new Vector2(mouthInner, m.rimHeight + wall));
  points.push(new Vector2(0.00015, m.rimHeight + wall));
  return points;
}

export function bulletLathePoints(look: CartridgeLook): Vector2[] {
  const m = cartridgeMetrics(look);
  const r = m.bulletRadius;
  const h = m.bulletLen;
  const points: Vector2[] = [new Vector2(0.00012, 0), new Vector2(r, 0)];

  if (look.bullet === "rn") {
    points.push(new Vector2(r, h * 0.42));
    points.push(new Vector2(r * 0.92, h * 0.62));
    points.push(new Vector2(r * 0.62, h * 0.82));
    points.push(new Vector2(r * 0.28, h * 0.95));
    points.push(new Vector2(0.00012, h));
  } else if (look.bullet === "bthp") {
    points.push(new Vector2(r, h * 0.38));
    points.push(new Vector2(r * 0.78, h * 0.62));
    points.push(new Vector2(r * 0.42, h * 0.82));
    points.push(new Vector2(r * 0.16, h * 0.94));
    points.push(new Vector2(r * 0.08, h));
    points.push(new Vector2(0.00012, h * 0.97));
  } else if (look.bullet === "vld" || look.bullet === "scenar") {
    points.push(new Vector2(r, h * 0.34));
    points.push(new Vector2(r * 0.72, h * 0.58));
    points.push(new Vector2(r * 0.38, h * 0.78));
    points.push(new Vector2(r * 0.14, h * 0.92));
    points.push(new Vector2(0.00012, h));
  } else {
    points.push(new Vector2(r, h * 0.4));
    points.push(new Vector2(r * 0.7, h * 0.68));
    points.push(new Vector2(r * 0.28, h * 0.88));
    points.push(new Vector2(0.00012, h));
  }

  return points;
}

export function tipLathePoints(look: CartridgeLook): Vector2[] | null {
  if (!look.tipColor) return null;
  const m = cartridgeMetrics(look);
  const h = m.bulletLen;
  const r = m.bulletRadius;
  return [
    new Vector2(0.0001, h * 0.78),
    new Vector2(r * 0.2, h * 0.78),
    new Vector2(r * 0.12, h * 0.9),
    new Vector2(0.0001, h * 1.04),
  ];
}
