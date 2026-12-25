import { useEffect, useRef } from "react";
import { getCaliber } from "../data/calibers";
import { getPress } from "../data/presses";
import { fmtInt, fmtMoney } from "../game/format";
import { drawBenchScene } from "../visual/drawBench";
import type { HandleHit, RangeFlash } from "../visual/scene";
import { SCENE_H, SCENE_W } from "../visual/scene";

interface BenchViewportProps {
  pressIndex: number;
  caliberId: string;
  supplies: number;
  loaded: number;
  cash: number;
  running: boolean;
  strokePulse: boolean;
  rangeFlash: RangeFlash | null;
  onPull: () => void;
}

export function BenchViewport({
  pressIndex,
  caliberId,
  supplies,
  loaded,
  cash,
  running,
  strokePulse,
  rangeFlash,
  onPull,
}: BenchViewportProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const handleRef = useRef<HandleHit>({ x: 0, y: 0, r: 28 });
  const propsRef = useRef({
    pressIndex,
    caliberId,
    supplies,
    loaded,
    cash,
    running,
    rangeFlash,
  });
  const manualStart = useRef<number | null>(null);
  const reducedMotion = useRef(false);

  useEffect(() => {
    propsRef.current = {
      pressIndex,
      caliberId,
      supplies,
      loaded,
      cash,
      running,
      rangeFlash,
    };
  }, [pressIndex, caliberId, supplies, loaded, cash, running, rangeFlash]);

  useEffect(() => {
    if (strokePulse) manualStart.current = performance.now();
  }, [strokePulse]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      reducedMotion.current = media.matches;
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frame = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const loop = (now: number) => {
      const props = propsRef.current;
      const press = getPress(props.pressIndex);
      const caliber = getCaliber(props.caliberId);
      let phase = 0;
      if (props.running && props.supplies > 0) {
        phase = (now % press.intervalMs) / press.intervalMs;
      } else if (manualStart.current !== null) {
        const t = (now - manualStart.current) / 420;
        if (t < 1) phase = t;
        else manualStart.current = null;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cssW = canvas.clientWidth;
      const cssH = canvas.clientHeight;
      ctx.clearRect(0, 0, cssW, cssH);
      const scale = Math.min(cssW / SCENE_W, cssH / SCENE_H);
      const ox = (cssW - SCENE_W * scale) / 2;
      const oy = (cssH - SCENE_H * scale) / 2;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);
      handleRef.current = drawBenchScene(ctx, {
        width: SCENE_W,
        height: SCENE_H,
        now,
        pressIndex: props.pressIndex,
        caliberId: props.caliberId,
        supplies: props.supplies,
        loaded: props.loaded,
        running: props.running,
        phase,
        cashLabel: fmtMoney(props.cash),
        rateLabel: `${press.roundsPerSecond} rds/sec`,
        pressName: press.shortName,
        caliberName: caliber.shortName,
        rangeFlash: props.rangeFlash,
        reducedMotion: reducedMotion.current,
      });
      ctx.restore();
      frame = window.requestAnimationFrame(loop);
    };

    frame = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  const tryPull = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cssW = rect.width;
    const cssH = rect.height;
    const scale = Math.min(cssW / SCENE_W, cssH / SCENE_H);
    const ox = (cssW - SCENE_W * scale) / 2;
    const oy = (cssH - SCENE_H * scale) / 2;
    const x = (clientX - rect.left - ox) / scale;
    const y = (clientY - rect.top - oy) / scale;
    const hit = handleRef.current;
    const dx = x - hit.x;
    const dy = y - hit.y;
    if (dx * dx + dy * dy <= hit.r * hit.r) onPull();
  };

  return (
    <div className="viewport">
      <canvas
        ref={canvasRef}
        className="viewport-canvas"
        role="img"
        aria-label="First-person reloading bench"
        onPointerDown={(event) => tryPull(event.clientX, event.clientY)}
      />
      <div className="viewport-hud">
        <span>
          Cash <strong>{fmtMoney(cash)}</strong>
        </span>
        <span>
          Supplies <strong>{fmtInt(supplies)}</strong>
        </span>
        <span>
          Loaded <strong>{fmtInt(loaded)}</strong>
        </span>
        <span>
          Rate <strong>{getPress(pressIndex).roundsPerSecond} rds/sec</strong>
        </span>
      </div>
    </div>
  );
}
