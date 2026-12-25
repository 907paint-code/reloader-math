import { drawBullet, drawCartridge, drawPrimer } from "./drawCartridge";
import { getCartridgeLook, getPressLook } from "./profiles";
import type { BenchScene, HandleHit } from "./scene";
import { SCENE_H, SCENE_W } from "./scene";

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function metal(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, dark: string, mid: string, hi: string) {
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, dark);
  g.addColorStop(0.28, mid);
  g.addColorStop(0.5, hi);
  g.addColorStop(0.74, mid);
  g.addColorStop(1, dark);
  return g;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawWall(ctx: CanvasRenderingContext2D) {
  const wall = ctx.createLinearGradient(0, 0, 0, 390);
  wall.addColorStop(0, "#3a3128");
  wall.addColorStop(1, "#2a241c");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, SCENE_W, 400);

  ctx.fillStyle = "#cbb892";
  ctx.fillRect(70, 28, 1140, 330);
  ctx.fillStyle = "#b9a57d";
  for (let y = 46; y < 340; y += 22) {
    for (let x = 88; x < 1190; x += 22) {
      ctx.beginPath();
      ctx.arc(x, y, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Loading manual
  ctx.fillStyle = "#6b2a22";
  roundRect(ctx, 120, 70, 78, 108, 4);
  ctx.fill();
  ctx.fillStyle = "#f0e2c4";
  ctx.fillRect(128, 82, 62, 8);
  ctx.fillStyle = "#d8c49a";
  ctx.font = "700 11px IBM Plex Sans, sans-serif";
  ctx.fillText("LOAD", 142, 128);
  ctx.font = "600 10px IBM Plex Sans, sans-serif";
  ctx.fillText("MANUAL", 132, 144);

  // Caliper
  ctx.strokeStyle = "#cfd5dc";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(250, 78);
  ctx.lineTo(250, 168);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(250, 92);
  ctx.lineTo(292, 92);
  ctx.moveTo(250, 148);
  ctx.lineTo(286, 148);
  ctx.stroke();
  ctx.fillStyle = "#9aa3ad";
  ctx.fillRect(246, 118, 28, 10);

  // Die boxes
  const boxes = [
    [340, 68, "#1f4f8a", "9mm"],
    [430, 68, "#2f5a40", ".223"],
    [520, 68, "#7a3b1d", ".45"],
  ];
  for (const [x, y, color, label] of boxes) {
    ctx.fillStyle = String(color);
    roundRect(ctx, Number(x), Number(y), 72, 52, 4);
    ctx.fill();
    ctx.fillStyle = "#f4efe4";
    ctx.font = "700 12px IBM Plex Sans, sans-serif";
    ctx.fillText(String(label), Number(x) + 16, Number(y) + 30);
  }

  // Powder jugs
  ctx.fillStyle = "#d9dde2";
  roundRect(ctx, 980, 62, 54, 86, 8);
  ctx.fill();
  ctx.fillStyle = "#3d6b3a";
  ctx.fillRect(992, 78, 30, 18);
  ctx.fillStyle = "#c5ccd3";
  roundRect(ctx, 1050, 74, 48, 74, 8);
  ctx.fill();
  ctx.fillStyle = "#8a3b22";
  ctx.fillRect(1060, 88, 28, 16);

  // Primer sleeves
  ctx.fillStyle = "#ece7dc";
  roundRect(ctx, 1120, 86, 28, 70, 4);
  ctx.fill();
  ctx.fillStyle = "#c9a24a";
  for (let i = 0; i < 5; i += 1) drawPrimer(ctx, 1134, 100 + i * 11, 0.85);

  // Shelf ammo cans
  ctx.fillStyle = "#3d4a32";
  roundRect(ctx, 150, 250, 120, 78, 6);
  ctx.fill();
  ctx.fillStyle = "#2c3624";
  ctx.fillRect(168, 242, 84, 12);
  ctx.fillStyle = "#d7c49a";
  ctx.font = "700 12px IBM Plex Sans, sans-serif";
  ctx.fillText("AMMO", 186, 294);

  ctx.fillStyle = "#4a3a28";
  roundRect(ctx, 1010, 248, 130, 82, 6);
  ctx.fill();
  ctx.fillStyle = "#d7c49a";
  ctx.fillText("BRASS", 1048, 294);
}

function drawBench(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = "#1a140e";
  ctx.fillRect(0, 360, SCENE_W, 400);

  const top = ctx.createLinearGradient(0, 368, 0, 760);
  top.addColorStop(0, "#8a5a32");
  top.addColorStop(0.18, "#c49258");
  top.addColorStop(0.55, "#a87440");
  top.addColorStop(1, "#6d4524");
  ctx.fillStyle = top;
  ctx.beginPath();
  ctx.moveTo(0, 392);
  ctx.lineTo(SCENE_W, 392);
  ctx.lineTo(SCENE_W, SCENE_H);
  ctx.lineTo(0, SCENE_H);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(70, 40, 16, 0.28)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 18; i += 1) {
    const y = 410 + i * 20;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(280, y + 6, 760, y - 5, SCENE_W, y + 3);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(255, 230, 190, 0.08)";
  ctx.fillRect(0, 392, SCENE_W, 18);
}

function pileCount(count: number, maxVisible: number) {
  if (count <= 0) return 0;
  return clamp(Math.ceil(Math.log2(count + 1) * 2.2), 1, maxVisible);
}

function drawTrays(ctx: CanvasRenderingContext2D, scene: BenchScene) {
  const look = getCartridgeLook(scene.caliberId);
  const scale = look.kind === "rifle" ? 1.15 : 1.45;

  // Brass tray
  ctx.fillStyle = "#5a4630";
  roundRect(ctx, 48, 560, 250, 150, 10);
  ctx.fill();
  ctx.fillStyle = "#3d2e1e";
  roundRect(ctx, 58, 572, 230, 126, 8);
  ctx.fill();
  ctx.fillStyle = "#d7c49a";
  ctx.font = "700 12px IBM Plex Sans, sans-serif";
  ctx.fillText("BRASS", 70, 590);
  const brassN = pileCount(scene.supplies, 18);
  for (let i = 0; i < brassN; i += 1) {
    const col = i % 6;
    const row = Math.floor(i / 6);
    drawCartridge(ctx, 86 + col * 34, 688 - row * 10, look, scale, false, (col - 2) * 0.04);
  }

  // Bullet tray
  ctx.fillStyle = "#4a4034";
  roundRect(ctx, 318, 590, 170, 120, 10);
  ctx.fill();
  ctx.fillStyle = "#2f281f";
  roundRect(ctx, 328, 602, 150, 96, 8);
  ctx.fill();
  ctx.fillStyle = "#d7c49a";
  ctx.fillText("BULLETS", 338, 620);
  const bulletN = pileCount(scene.supplies, 12);
  for (let i = 0; i < bulletN; i += 1) {
    drawBullet(ctx, 350 + (i % 6) * 22, 688 - Math.floor(i / 6) * 12, look, scale * 0.95);
  }

  // Primer tray
  ctx.fillStyle = "#3f4650";
  roundRect(ctx, 508, 640, 110, 70, 8);
  ctx.fill();
  ctx.fillStyle = "#d7c49a";
  ctx.fillText("PRIMERS", 522, 658);
  const primerN = pileCount(scene.supplies, 8);
  for (let i = 0; i < primerN; i += 1) {
    drawPrimer(ctx, 528 + (i % 4) * 20, 678 + Math.floor(i / 4) * 16, 1);
  }

  // Powder measure on bench for single stage
  if (scene.pressIndex === 0) {
    ctx.fillStyle = metal(ctx, 980, 470, 70, "#4a5158", "#8b949e", "#e6edf2");
    roundRect(ctx, 980, 500, 78, 120, 8);
    ctx.fill();
    ctx.fillStyle = "rgba(180, 210, 230, 0.35)";
    roundRect(ctx, 992, 430, 54, 78, 10);
    ctx.fill();
    const powderH = 70 * clamp(scene.supplies / 80, 0.08, 1);
    ctx.fillStyle = "#5a5648";
    ctx.fillRect(996, 504 - powderH, 46, powderH);
    ctx.fillStyle = "#d7c49a";
    ctx.fillText("POWDER", 988, 640);
  }
}

function drawCatch(
  ctx: CanvasRenderingContext2D,
  scene: BenchScene,
  style: "tray" | "bin" | "can",
) {
  const look = getCartridgeLook(scene.caliberId);
  const scale = look.kind === "rifle" ? 1.05 : 1.3;
  const fill = pileCount(scene.loaded, style === "can" ? 20 : 16);

  if (style === "can") {
    ctx.fillStyle = "#3d4a32";
    roundRect(ctx, 980, 545, 230, 165, 8);
    ctx.fill();
    ctx.fillStyle = "#2c3624";
    ctx.fillRect(1004, 532, 180, 18);
    ctx.fillStyle = "#1f281b";
    roundRect(ctx, 996, 568, 198, 126, 6);
    ctx.fill();
    ctx.fillStyle = "#d7c49a";
    ctx.font = "700 12px IBM Plex Sans, sans-serif";
    ctx.fillText("LOADED CAN", 1038, 560);
  } else if (style === "bin") {
    ctx.fillStyle = "#1f4f8a";
    roundRect(ctx, 990, 555, 220, 155, 12);
    ctx.fill();
    ctx.fillStyle = "#16365e";
    roundRect(ctx, 1004, 572, 192, 122, 8);
    ctx.fill();
    ctx.fillStyle = "#d7e6f7";
    ctx.font = "700 12px IBM Plex Sans, sans-serif";
    ctx.fillText("CATCH BIN", 1050, 568);
  } else {
    ctx.fillStyle = "#5a4630";
    roundRect(ctx, 990, 560, 220, 150, 10);
    ctx.fill();
    ctx.fillStyle = "#3d2e1e";
    roundRect(ctx, 1002, 574, 196, 122, 8);
    ctx.fill();
    ctx.fillStyle = "#d7c49a";
    ctx.font = "700 12px IBM Plex Sans, sans-serif";
    ctx.fillText("LOADED", 1064, 590);
  }

  for (let i = 0; i < fill; i += 1) {
    const col = i % 5;
    const row = Math.floor(i / 5);
    drawCartridge(ctx, 1030 + col * 34, 688 - row * 9, look, scale, true, (col - 2) * 0.05);
  }
}

function drawSingleStage(ctx: CanvasRenderingContext2D, scene: BenchScene): HandleHit {
  const look = getCartridgeLook(scene.caliberId);
  const stroke = scene.reducedMotion ? (scene.phase > 0.5 ? 1 : 0) : Math.sin(scene.phase * Math.PI);
  const ramY = 455 - stroke * 78;
  const handleAngle = -0.55 + stroke * 1.15;

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 10;

  // Cast iron O-frame
  ctx.fillStyle = metal(ctx, 500, 250, 280, "#1d3324", "#2f5d3a", "#6f9a74");
  ctx.beginPath();
  ctx.ellipse(640, 400, 158, 168, 0, 0, Math.PI * 2);
  ctx.ellipse(640, 400, 78, 108, 0, 0, Math.PI * 2, true);
  ctx.fill("evenodd");
  ctx.shadowColor = "transparent";

  ctx.strokeStyle = "rgba(180, 220, 180, 0.28)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(640, 400, 150, 160, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Die
  ctx.fillStyle = metal(ctx, 612, 248, 56, "#3a4046", "#8b949c", "#e8eef2");
  roundRect(ctx, 616, 236, 48, 78, 6);
  ctx.fill();
  ctx.fillStyle = "#2a3036";
  ctx.fillRect(628, 300, 24, 18);

  // Ram + shellholder
  ctx.fillStyle = metal(ctx, 624, ramY, 32, "#4a5158", "#9aa3ab", "#f2f5f7");
  roundRect(ctx, 626, ramY, 28, 150, 4);
  ctx.fill();
  ctx.fillStyle = metal(ctx, 608, ramY - 10, 64, "#6a5428", "#c4a46a", "#f0dc9a");
  roundRect(ctx, 610, ramY - 8, 60, 16, 3);
  ctx.fill();

  const caseY = ramY - 10;
  const finished = stroke > 0.72;
  drawCartridge(ctx, 640, caseY, look, look.kind === "rifle" ? 1.15 : 1.45, finished);

  // Base
  ctx.fillStyle = metal(ctx, 470, 530, 340, "#2a2e2c", "#5a615c", "#c5ccc6");
  roundRect(ctx, 500, 528, 280, 28, 4);
  ctx.fill();
  ctx.restore();

  // Handle
  const hx = 790;
  const hy = 430;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(handleAngle);
  ctx.strokeStyle = metal(ctx, 0, 0, 160, "#3a4046", "#9aa3ab", "#f4f7f8");
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(168, 0);
  ctx.stroke();
  const knob = ctx.createRadialGradient(176, -4, 3, 180, 0, 16);
  knob.addColorStop(0, "#f0d7a0");
  knob.addColorStop(1, "#8a5a28");
  ctx.fillStyle = knob;
  ctx.beginPath();
  ctx.arc(180, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tipX = hx + Math.cos(handleAngle) * 180;
  const tipY = hy + Math.sin(handleAngle) * 180;
  return { x: tipX, y: tipY, r: 46 };
}

function drawDillon(ctx: CanvasRenderingContext2D, scene: BenchScene): HandleHit {
  const look = getCartridgeLook(scene.caliberId);
  const press = getPressLook(scene.pressIndex);
  const stroke = scene.reducedMotion ? (scene.phase > 0.5 ? 1 : 0) : Math.sin(scene.phase * Math.PI);
  const ramY = 448 - stroke * 70;
  const handleAngle = -0.35 + stroke * 1.05;
  const index = scene.reducedMotion ? 0 : scene.phase;
  const plateR = press.stations >= 8 ? 78 : 68;
  const heavy = press.stations >= 8;

  if (press.casefeeder) {
    ctx.fillStyle = metal(ctx, 560, 70, 160, "#16365e", "#2d6cb5", "#9ec4ea");
    ctx.beginPath();
    ctx.ellipse(640, 118, 92, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1a3f70";
    ctx.beginPath();
    ctx.ellipse(640, 108, 70, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = metal(ctx, 628, 140, 24, "#4a5158", "#9aa3ab", "#e8eef2");
    ctx.fillRect(628, 140, 24, 150);
    const drop = (scene.phase * 3) % 1;
    drawCartridge(ctx, 640, 168 + drop * 90, look, 0.85, false);
  }

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = metal(ctx, 470, 230, 340, "#123056", "#1f4f8a", "#6aa0d8");
  roundRect(ctx, heavy ? 455 : 480, 248, heavy ? 370 : 320, heavy ? 300 : 280, 16);
  ctx.fill();
  ctx.shadowColor = "transparent";

  // Toolhead
  ctx.fillStyle = metal(ctx, 520, 250, 240, "#16365e", "#2d6cb5", "#b7d4f0");
  roundRect(ctx, heavy ? 500 : 530, 236, heavy ? 280 : 220, 36, 6);
  ctx.fill();

  // Dies
  const dieCount = press.stations >= 8 ? 5 : press.stations >= 5 ? 4 : 3;
  for (let i = 0; i < dieCount; i += 1) {
    const dx = 560 + i * (heavy ? 36 : 42);
    ctx.fillStyle = metal(ctx, dx, 250, 22, "#3a4046", "#8b949c", "#e8eef2");
    roundRect(ctx, dx, 268, 22, 54, 4);
    ctx.fill();
  }
  if (press.swager) {
    ctx.fillStyle = "#c4a46a";
    roundRect(ctx, 548, 300, 18, 28, 3);
    ctx.fill();
  }

  // Powder hopper
  ctx.fillStyle = "rgba(190, 220, 240, 0.38)";
  roundRect(ctx, 700, 150, 62, 96, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(220, 235, 245, 0.7)";
  ctx.lineWidth = 2;
  ctx.stroke();
  const powderH = 80 * clamp(scene.supplies / 90, 0.1, 1);
  ctx.fillStyle = "#5c5848";
  ctx.fillRect(708, 238 - powderH, 46, powderH);
  ctx.fillStyle = metal(ctx, 708, 246, 46, "#4a5158", "#8b949c", "#e6edf2");
  ctx.fillRect(712, 246, 38, 16 + stroke * 8);

  // Primer tube
  ctx.fillStyle = "rgba(230, 236, 240, 0.55)";
  roundRect(ctx, 500, 168, 22, 110, 8);
  ctx.fill();
  for (let i = 0; i < 6; i += 1) drawPrimer(ctx, 511, 186 + i * 14, 0.7);

  // Ram
  ctx.fillStyle = metal(ctx, 620, ramY, 40, "#4a5158", "#9aa3ab", "#f2f5f7");
  roundRect(ctx, 622, ramY, 36, 160, 5);
  ctx.fill();

  // Shellplate
  ctx.save();
  ctx.translate(640, 500);
  ctx.rotate(index * ((Math.PI * 2) / press.stations));
  ctx.fillStyle = metal(ctx, -plateR, -plateR, plateR * 2, "#6a5428", "#c4a46a", "#f0dc9a");
  ctx.beginPath();
  ctx.arc(0, 0, plateR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3a2e18";
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < press.stations; i += 1) {
    const a = (i / press.stations) * Math.PI * 2 - Math.PI / 2;
    const sx = Math.cos(a) * (plateR - 18);
    const sy = Math.sin(a) * (plateR - 18);
    const stage = i / press.stations;
    drawCartridge(ctx, sx, sy + 10, look, look.kind === "rifle" ? 0.72 : 0.9, stage > 0.7);
  }
  ctx.restore();

  // Chute + ejecting round
  ctx.strokeStyle = "#8b949c";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(710, 520);
  ctx.quadraticCurveTo(820, 540, 980, 600);
  ctx.stroke();
  if (scene.phase > 0.62 || scene.running) {
    const t = scene.phase > 0.62 ? (scene.phase - 0.62) / 0.38 : 0;
    drawCartridge(ctx, 730 + t * 250, 530 + t * 70, look, 0.85, true, 0.6);
  }

  ctx.fillStyle = metal(ctx, 500, 530, 280, "#123056", "#1f4f8a", "#6aa0d8");
  roundRect(ctx, 510, 538, 260, 24, 4);
  ctx.fill();
  ctx.restore();

  if (press.autoDrive) {
    ctx.fillStyle = metal(ctx, 400, 430, 90, "#2a3036", "#5a636c", "#d5dde4");
    roundRect(ctx, 392, 430, 96, 110, 8);
    ctx.fill();
    ctx.fillStyle = scene.running ? "#3dcc6e" : "#6a3030";
    ctx.beginPath();
    ctx.arc(418, 456, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0d1a12";
    roundRect(ctx, 432, 448, 46, 18, 3);
    ctx.fill();
    ctx.fillStyle = "#7dcea0";
    ctx.font = "700 10px IBM Plex Mono, monospace";
    ctx.fillText(scene.running ? "RUN" : "IDLE", 438, 461);
    ctx.fillStyle = "#d7e6f7";
    ctx.font = "600 10px IBM Plex Sans, sans-serif";
    ctx.fillText("AUTO", 416, 500);
    ctx.fillText("DRIVE", 412, 514);
  }

  const hx = 800;
  const hy = 430;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(handleAngle);
  ctx.strokeStyle = metal(ctx, 0, 0, 150, "#16365e", "#6aa0d8", "#e8f2fb");
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(150, 0);
  ctx.stroke();
  ctx.fillStyle = "#d7e6f7";
  ctx.beginPath();
  ctx.arc(162, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  return {
    x: hx + Math.cos(handleAngle) * 162,
    y: hy + Math.sin(handleAngle) * 162,
    r: 46,
  };
}

function drawRangeFlash(ctx: CanvasRenderingContext2D, scene: BenchScene) {
  if (!scene.rangeFlash) return;
  const age = scene.now - scene.rangeFlash.startedAt;
  if (age > 1100) return;
  const t = clamp(age / 1100, 0, 1);
  ctx.fillStyle = `rgba(12, 16, 12, ${0.55 * (1 - t)})`;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  ctx.save();
  ctx.translate(640, 300);
  ctx.fillStyle = "#c5ccd3";
  ctx.beginPath();
  ctx.arc(0, 0, 78, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#8b949c";
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d9a441";
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(255, 220, 120, ${1 - t})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 90 + t * 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = `rgba(255, 236, 180, ${1 - t})`;
  ctx.font = "700 36px IBM Plex Sans, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`+$${scene.rangeFlash.amount.toFixed(2)} saved`, 640, 430);
  ctx.font = "600 16px IBM Plex Sans, sans-serif";
  ctx.fillText(`${scene.rangeFlash.rounds} rds on steel`, 640, 458);
  ctx.textAlign = "left";

  const look = getCartridgeLook(scene.caliberId);
  for (let i = 0; i < 6; i += 1) {
    drawCartridge(
      ctx,
      520 + i * 40 + t * 20,
      520 + Math.sin(i + t * 6) * 18,
      look,
      0.55,
      false,
      0.8 + i * 0.1,
    );
  }
}

export function drawBenchScene(ctx: CanvasRenderingContext2D, scene: BenchScene): HandleHit {
  ctx.clearRect(0, 0, SCENE_W, SCENE_H);
  drawWall(ctx);
  drawBench(ctx);
  drawTrays(ctx, scene);
  const press = getPressLook(scene.pressIndex);
  const handle = press.family === "single" ? drawSingleStage(ctx, scene) : drawDillon(ctx, scene);
  drawCatch(ctx, scene, press.catchStyle);

  ctx.fillStyle = "rgba(12, 10, 8, 0.55)";
  roundRect(ctx, 24, 18, 430, 36, 8);
  ctx.fill();
  ctx.fillStyle = "#f4efe4";
  ctx.font = "600 14px IBM Plex Sans, sans-serif";
  ctx.fillText(`${scene.pressName}  ·  ${scene.caliberName}  ·  ${scene.rateLabel}`, 38, 41);

  ctx.fillStyle = "rgba(244, 239, 228, 0.8)";
  ctx.font = "600 13px IBM Plex Sans, sans-serif";
  ctx.fillText("Pull the handle or press Space", 24, 742);

  drawRangeFlash(ctx, scene);
  return handle;
}
