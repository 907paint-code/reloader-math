import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

function makeCanvas(size: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2D canvas unavailable for procedural textures");
  }
  return { canvas, ctx };
}

export function createWoodTexture(): CanvasTexture {
  const { canvas, ctx } = makeCanvas(512);
  ctx.fillStyle = "#b07a42";
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 46; i += 1) {
    const y = (i / 46) * 512;
    const shade = 140 + ((i * 17) % 40);
    ctx.strokeStyle = `rgba(${shade}, ${Math.floor(shade * 0.62)}, ${Math.floor(shade * 0.32)}, 0.38)`;
    ctx.lineWidth = 1.4 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 16) {
      const wave = Math.sin(x * 0.03 + i * 0.7) * 5 + Math.sin(x * 0.011 + i) * 3;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 18; i += 1) {
    const x = (i * 73) % 512;
    ctx.strokeStyle = "rgba(90, 48, 18, 0.18)";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 20, 160, x - 16, 340, x + 8, 512);
    ctx.stroke();
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(2.4, 1.6);
  texture.anisotropy = 8;
  return texture;
}

export function createPegboardTexture(): CanvasTexture {
  const { canvas, ctx } = makeCanvas(512);
  ctx.fillStyle = "#cbb892";
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "#b39a72";
  for (let y = 16; y < 512; y += 28) {
    for (let x = 16; x < 512; x += 28) {
      ctx.beginPath();
      ctx.arc(x, y, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#8d7654";
      ctx.beginPath();
      ctx.arc(x + 0.6, y + 0.8, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#b39a72";
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(3.2, 1.8);
  return texture;
}

export function createLabelTexture(text: string, bg: string, fg = "#f4efe4"): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2D canvas unavailable for label texture");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = fg;
  ctx.font = "700 42px IBM Plex Sans, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 68);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
