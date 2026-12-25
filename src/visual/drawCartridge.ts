import type { CartridgeLook } from "./profiles";

function brassGradient(ctx: CanvasRenderingContext2D, x: number, w: number) {
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, "#6d4e1c");
  g.addColorStop(0.22, "#c9a24a");
  g.addColorStop(0.48, "#f0dc9a");
  g.addColorStop(0.72, "#b8893a");
  g.addColorStop(1, "#5c4016");
  return g;
}

function copperGradient(ctx: CanvasRenderingContext2D, x: number, w: number) {
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, "#6a3a1c");
  g.addColorStop(0.28, "#c47a45");
  g.addColorStop(0.5, "#f0c09a");
  g.addColorStop(0.74, "#b56a38");
  g.addColorStop(1, "#5a3016");
  return g;
}

export function cartridgePixelHeight(look: CartridgeLook, scale: number, finished: boolean): number {
  return (look.caseLen + (finished ? look.bulletLen * 0.72 : 0)) * scale;
}

export function drawCartridge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  look: CartridgeLook,
  scale: number,
  finished: boolean,
  rotation = 0,
): void {
  const caseH = look.caseLen * scale;
  const caseW = look.caseWidth * scale;
  const neckW = look.neckWidth * scale;
  const bulletH = look.bulletLen * scale;
  const rimH = Math.max(1.2, 1.6 * scale);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);

  ctx.fillStyle = "rgba(20, 12, 6, 0.28)";
  ctx.beginPath();
  ctx.ellipse(1.2, 1.4, caseW * 0.55, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = brassGradient(ctx, 0, caseW);
  ctx.beginPath();
  if (look.kind === "pistol") {
    ctx.moveTo(-caseW / 2, 0);
    ctx.lineTo(-caseW / 2, -caseH + rimH);
    ctx.quadraticCurveTo(-caseW / 2, -caseH, -neckW / 2, -caseH);
    ctx.lineTo(neckW / 2, -caseH);
    ctx.quadraticCurveTo(caseW / 2, -caseH, caseW / 2, -caseH + rimH);
    ctx.lineTo(caseW / 2, 0);
    ctx.closePath();
  } else {
    const shoulderY = -caseH * look.shoulder;
    ctx.moveTo(-caseW / 2, 0);
    ctx.lineTo(-caseW / 2, shoulderY);
    ctx.lineTo(-neckW / 2, -caseH);
    ctx.lineTo(neckW / 2, -caseH);
    ctx.lineTo(caseW / 2, shoulderY);
    ctx.lineTo(caseW / 2, 0);
    ctx.closePath();
  }
  ctx.fill();

  ctx.fillStyle = "#8a6a28";
  ctx.fillRect(-caseW / 2 - 0.6, -rimH, caseW + 1.2, rimH);
  ctx.fillStyle = "rgba(255, 236, 180, 0.35)";
  ctx.fillRect(-caseW * 0.18, -caseH + 2, caseW * 0.16, caseH - 4);

  ctx.fillStyle = "#3a2a12";
  ctx.beginPath();
  ctx.arc(0, -rimH * 0.45, Math.max(1.1, caseW * 0.16), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c9b48a";
  ctx.beginPath();
  ctx.arc(0, -rimH * 0.45, Math.max(0.6, caseW * 0.08), 0, Math.PI * 2);
  ctx.fill();

  if (finished) {
    const bw = neckW * 0.96;
    ctx.fillStyle = copperGradient(ctx, 0, bw);
    ctx.beginPath();
    ctx.moveTo(-bw / 2, -caseH + 1);
    if (look.bullet === "rn") {
      ctx.lineTo(-bw / 2, -caseH - bulletH * 0.55);
      ctx.quadraticCurveTo(-bw / 2, -caseH - bulletH, 0, -caseH - bulletH);
      ctx.quadraticCurveTo(bw / 2, -caseH - bulletH, bw / 2, -caseH - bulletH * 0.55);
    } else if (look.bullet === "vld" || look.bullet === "scenar") {
      ctx.lineTo(-bw / 2, -caseH - bulletH * 0.42);
      ctx.quadraticCurveTo(-bw * 0.28, -caseH - bulletH * 0.82, 0, -caseH - bulletH);
      ctx.quadraticCurveTo(bw * 0.28, -caseH - bulletH * 0.82, bw / 2, -caseH - bulletH * 0.42);
    } else {
      ctx.lineTo(-bw / 2, -caseH - bulletH * 0.48);
      ctx.lineTo(0, -caseH - bulletH);
      ctx.lineTo(bw / 2, -caseH - bulletH * 0.48);
    }
    ctx.lineTo(bw / 2, -caseH + 1);
    ctx.closePath();
    ctx.fill();

    if (look.bullet === "bthp" || look.bullet === "scenar") {
      ctx.fillStyle = "#2a2118";
      ctx.beginPath();
      ctx.ellipse(0, -caseH - bulletH + 1.4, bw * 0.16, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (look.tipColor) {
      ctx.fillStyle = look.tipColor;
      ctx.beginPath();
      ctx.moveTo(-bw * 0.16, -caseH - bulletH * 0.78);
      ctx.lineTo(0, -caseH - bulletH - 1.5);
      ctx.lineTo(bw * 0.16, -caseH - bulletH * 0.78);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255, 230, 200, 0.28)";
    ctx.fillRect(-bw * 0.16, -caseH - bulletH * 0.55, bw * 0.12, bulletH * 0.4);
  }

  ctx.restore();
}

export function drawBullet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  look: CartridgeLook,
  scale: number,
  rotation = 0,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  const bw = look.neckWidth * scale * 0.96;
  const bulletH = look.bulletLen * scale;
  ctx.fillStyle = copperGradient(ctx, 0, bw);
  ctx.beginPath();
  ctx.moveTo(-bw / 2, 0);
  if (look.bullet === "rn") {
    ctx.lineTo(-bw / 2, -bulletH * 0.55);
    ctx.quadraticCurveTo(-bw / 2, -bulletH, 0, -bulletH);
    ctx.quadraticCurveTo(bw / 2, -bulletH, bw / 2, -bulletH * 0.55);
  } else {
    ctx.lineTo(-bw / 2, -bulletH * 0.45);
    ctx.lineTo(0, -bulletH);
    ctx.lineTo(bw / 2, -bulletH * 0.45);
  }
  ctx.lineTo(bw / 2, 0);
  ctx.closePath();
  ctx.fill();
  if (look.tipColor) {
    ctx.fillStyle = look.tipColor;
    ctx.beginPath();
    ctx.moveTo(-bw * 0.16, -bulletH * 0.78);
    ctx.lineTo(0, -bulletH - 1.2);
    ctx.lineTo(bw * 0.16, -bulletH * 0.78);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawPrimer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
): void {
  const r = 3.1 * scale;
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r);
  g.addColorStop(0, "#f2e2b0");
  g.addColorStop(0.55, "#c4a46a");
  g.addColorStop(1, "#6d5428");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(40, 28, 10, 0.45)";
  ctx.lineWidth = 0.8;
  ctx.stroke();
}
