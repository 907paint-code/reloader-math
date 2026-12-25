import { useEffect, useRef, useState } from "react";
import { getCaliber } from "../data/calibers";
import { getPress } from "../data/presses";
import { isMuted, playStroke, setMuted, unlockAudio } from "../game/sound";
import { BenchScene3D } from "../scene/BenchScene3D";
import type { CameraMode, SceneAccessories } from "../scene/types";
import { drawBenchScene } from "../visual/drawBench";
import type { RangeFlash } from "../visual/scene";
import { SCENE_H, SCENE_W } from "../visual/scene";

interface BenchViewportProps {
  pressIndex: number;
  caliberId: string;
  supplies: number;
  loaded: number;
  running: boolean;
  strokePulse: boolean;
  rangeFlash: RangeFlash | null;
  ownedCalibers: string[];
  accessories: SceneAccessories;
  onPull: () => void;
  onScrounge: () => void;
  onShoot: () => void;
}

export function BenchViewport({
  pressIndex,
  caliberId,
  supplies,
  loaded,
  running,
  strokePulse,
  rangeFlash,
  ownedCalibers,
  accessories,
  onPull,
  onScrounge,
  onShoot,
}: BenchViewportProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fallbackRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<BenchScene3D | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [cameraMode, setCameraMode] = useState<CameraMode>("bench");
  const cameraModeRef = useRef<CameraMode>("bench");
  const autoRange = useRef(false);
  const rangeReturnTimer = useRef<number | null>(null);
  const [muted, setMutedState] = useState(() => isMuted());
  const [hoverLabel, setHoverLabel] = useState<string | null>(null);
  const [hoverPos, setHoverPos] = useState({ x: 0, y: 0 });
  const [desktopHint, setDesktopHint] = useState(true);
  const propsRef = useRef({
    pressIndex,
    caliberId,
    supplies,
    loaded,
    running,
    rangeFlash,
    cameraMode,
    ownedCalibers,
    accessories,
  });
  const pointerRef = useRef({ x: 0, y: 0 });
  const manualStart = useRef<number | null>(null);
  const reducedMotion = useRef(false);
  const lastPhase = useRef(0);
  const lastLoaded = useRef(loaded);

  useEffect(() => {
    propsRef.current = {
      pressIndex,
      caliberId,
      supplies,
      loaded,
      running,
      rangeFlash,
      cameraMode,
      ownedCalibers,
      accessories,
    };
  }, [pressIndex, caliberId, supplies, loaded, running, rangeFlash, cameraMode, ownedCalibers, accessories]);

  useEffect(() => {
    cameraModeRef.current = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    if (!rangeFlash) return;
    if (cameraModeRef.current !== "range") {
      autoRange.current = true;
      setCameraMode("range");
    }
    if (rangeReturnTimer.current !== null) window.clearTimeout(rangeReturnTimer.current);
    rangeReturnTimer.current = window.setTimeout(() => {
      if (autoRange.current) {
        autoRange.current = false;
        setCameraMode("bench");
      }
    }, 2200);
    return () => {
      if (rangeReturnTimer.current !== null) window.clearTimeout(rangeReturnTimer.current);
    };
  }, [rangeFlash]);

  useEffect(() => {
    if (strokePulse) {
      manualStart.current = performance.now();
      playStroke(getPress(pressIndex).roundsPerSecond);
    }
  }, [strokePulse, pressIndex]);

  useEffect(() => {
    if (loaded > lastLoaded.current && running) {
      playStroke(getPress(pressIndex).roundsPerSecond);
    }
    lastLoaded.current = loaded;
  }, [loaded, running, pressIndex]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktop = window.matchMedia("(min-width: 721px)");
    const sync = () => {
      reducedMotion.current = media.matches;
      setDesktopHint(desktop.matches);
    };
    sync();
    media.addEventListener("change", sync);
    desktop.addEventListener("change", sync);
    return () => {
      media.removeEventListener("change", sync);
      desktop.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const scene = BenchScene3D.tryCreate(canvas);
    if (!scene) {
      setWebglFailed(true);
      return;
    }
    sceneRef.current = scene;
    setWebglFailed(false);

    let frame = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      scene.resize(rect.width, rect.height);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const loop = (now: number) => {
      const props = propsRef.current;
      const press = getPress(props.pressIndex);
      let phase = 0;
      if (props.running && props.supplies > 0) {
        phase = (now % press.intervalMs) / press.intervalMs;
        if (phase < lastPhase.current && lastPhase.current > 0.7) {
          playStroke(press.roundsPerSecond);
        }
      } else if (manualStart.current !== null) {
        const t = (now - manualStart.current) / 420;
        if (t < 1) phase = t;
        else manualStart.current = null;
      }
      lastPhase.current = phase;
      scene.render(now, {
        pressIndex: props.pressIndex,
        caliberId: props.caliberId,
        supplies: props.supplies,
        loaded: props.loaded,
        running: props.running,
        phase,
        rangeFlash: props.rangeFlash,
        reducedMotion: reducedMotion.current,
        cameraMode: props.cameraMode,
        pointerX: pointerRef.current.x,
        pointerY: pointerRef.current.y,
        ownedCalibers: props.ownedCalibers,
        accessories: props.accessories,
      });
      frame = window.requestAnimationFrame(loop);
    };

    frame = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!webglFailed) return;
    const canvas = fallbackRef.current;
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
      drawBenchScene(ctx, {
        width: SCENE_W,
        height: SCENE_H,
        now,
        pressIndex: props.pressIndex,
        caliberId: props.caliberId,
        supplies: props.supplies,
        loaded: props.loaded,
        running: props.running,
        phase,
        cashLabel: "",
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
  }, [webglFailed]);

  const press = getPress(pressIndex);
  const caliber = getCaliber(caliberId);
  const showFlash = Boolean(rangeFlash);

  return (
    <div
      className="viewport"
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
          y: -(((event.clientY - rect.top) / rect.height) * 2 - 1),
        };
        const canvas = canvasRef.current;
        const pick = canvas && sceneRef.current ? sceneRef.current.pick(event.clientX, event.clientY, canvas) : null;
        const label =
          pick === "brass" ? "Scrounge Brass" : pick === "shoot" ? "Shoot Loaded Ammo" : pick === "stroke" ? "+1 Stroke" : null;
        setHoverLabel(label);
        setHoverPos({ x: event.clientX - rect.left, y: event.clientY - rect.top });
      }}
      onPointerLeave={() => {
        pointerRef.current = { x: 0, y: 0 };
        setHoverLabel(null);
      }}
    >
      {webglFailed ? (
        <canvas
          ref={fallbackRef}
          className="viewport-canvas"
          role="img"
          aria-label="First-person reloading bench"
          onPointerDown={() => {
            unlockAudio();
            onPull();
          }}
        />
      ) : (
        <canvas
          ref={canvasRef}
          className="viewport-canvas"
          role="img"
          aria-label="First-person 3D reloading bench"
          onPointerDown={(event) => {
            unlockAudio();
            const pick = sceneRef.current?.pick(event.clientX, event.clientY, event.currentTarget) ?? null;
            if (pick === "brass") onScrounge();
            else if (pick === "shoot") onShoot();
            else onPull();
          }}
        />
      )}

      <div className="viewport-status">
        <strong>
          {press.shortName} · {caliber.shortName} · {press.roundsPerSecond} rds/sec
        </strong>
        {desktopHint ? <span>Click press or Space</span> : null}
      </div>

      <div className="viewport-controls">
        <div className="viewport-toggle" role="group" aria-label="Camera view">
          <button
            type="button"
            className={cameraMode === "bench" ? "is-active" : ""}
            onClick={(event) => {
              event.stopPropagation();
              autoRange.current = false;
              setCameraMode("bench");
            }}
          >
            Bench
          </button>
          <button
            type="button"
            className={cameraMode === "closeup" ? "is-active" : ""}
            onClick={(event) => {
              event.stopPropagation();
              autoRange.current = false;
              setCameraMode("closeup");
            }}
          >
            Close-Up
          </button>
          <button
            type="button"
            className={cameraMode === "range" ? "is-active" : ""}
            onClick={(event) => {
              event.stopPropagation();
              autoRange.current = false;
              setCameraMode("range");
            }}
          >
            Range
          </button>
        </div>
        <button
          type="button"
          className="viewport-sound"
          onClick={(event) => {
            event.stopPropagation();
            unlockAudio();
            const next = !muted;
            setMuted(next);
            setMutedState(next);
          }}
        >
          {muted ? "Unmute" : "Sound"}
        </button>
      </div>

      {hoverLabel ? (
        <div className="bench-hover" style={{ left: hoverPos.x + 12, top: hoverPos.y + 12 }}>
          {hoverLabel}
        </div>
      ) : null}

      {showFlash && rangeFlash ? (
        <>
          <div className="range-popup" role="status">
            <strong>
              +${rangeFlash.amount.toFixed(2)} saved · {rangeFlash.rounds} rds on steel
            </strong>
          </div>
        </>
      ) : null}

      {webglFailed ? (
        <p className="viewport-fallback-note">3D view unavailable — showing the bench diagram.</p>
      ) : null}
    </div>
  );
}
