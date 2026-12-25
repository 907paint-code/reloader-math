import {
  ACESFilmicToneMapping,
  AmbientLight,
  Color,
  DirectionalLight,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  PointLight,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { getPressLook } from "../visual/profiles";
import { createCartridgeCache, disposeCartridgeCache } from "./cartridge";
import { createBenchMaterials, disposeMaterials } from "./materials";
import { animatePress, createPressRig } from "./presses";
import { createRangeFx } from "./rangeFx";
import { createPegboardTexture, createWoodTexture } from "./textures";
import type { CameraMode, PressRig, SceneInput } from "./types";
import { createWorkshop, type WorkshopRig } from "./workshop";

const BENCH_POS = new Vector3(0.14, 0.84, 1.46);
const BENCH_LOOK = new Vector3(0.0, 0.36, 0.02);
const CLOSE_POS = new Vector3(0.05, 0.58, 0.7);
const CLOSE_LOOK = new Vector3(0.0, 0.4, 0.0);

export class BenchScene3D {
  readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(42, 1, 0.05, 20);
  private readonly materials;
  private readonly cache = createCartridgeCache();
  private readonly workshop: WorkshopRig;
  private readonly rangeFx;
  private readonly wood;
  private readonly peg;
  private press: PressRig | null = null;
  private pressIndex = -1;
  private caliberId = "";
  private supplies = -1;
  private loaded = -1;
  private cameraMode: CameraMode = "bench";
  private readonly camPos = BENCH_POS.clone();
  private readonly camLook = BENCH_LOOK.clone();
  private pointerX = 0;
  private pointerY = 0;

  private constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.setClearColor(new Color(0x1a140e), 1);

    this.wood = createWoodTexture();
    this.peg = createPegboardTexture();
    this.materials = createBenchMaterials(this.wood, this.peg);
    this.workshop = createWorkshop(this.materials, this.cache);
    this.rangeFx = createRangeFx(this.materials, this.cache);
    this.scene.add(this.workshop.root);
    this.scene.add(this.camera);
    this.rangeFx.root.position.set(-0.02, 0.02, -0.78);
    this.camera.add(this.rangeFx.root);
    this.scene.background = new Color(0x241c14);

    const hemi = new HemisphereLight(0xffe2c0, 0x2a2218, 0.62);
    this.scene.add(hemi);
    this.scene.add(new AmbientLight(0xfff1dc, 0.18));

    const key = new DirectionalLight(0xffe6c4, 1.35);
    key.position.set(-0.6, 1.8, 0.9);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.2;
    key.shadow.camera.far = 6;
    key.shadow.camera.left = -1.4;
    key.shadow.camera.right = 1.4;
    key.shadow.camera.top = 1.4;
    key.shadow.camera.bottom = -1.2;
    this.scene.add(key);

    const task = new PointLight(0xffd7a1, 1.8, 3.2, 1.6);
    task.position.set(0.05, 1.35, 0.35);
    task.castShadow = true;
    this.scene.add(task);

    const fill = new DirectionalLight(0xc9d8ea, 0.35);
    fill.position.set(0.9, 0.7, 1.1);
    this.scene.add(fill);

    this.camera.position.copy(BENCH_POS);
    this.camera.lookAt(BENCH_LOOK);
  }

  static tryCreate(canvas: HTMLCanvasElement): BenchScene3D | null {
    try {
      return new BenchScene3D(canvas);
    } catch {
      return null;
    }
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
  }

  setInput(input: SceneInput): void {
    this.cameraMode = input.cameraMode;
    this.pointerX = input.pointerX;
    this.pointerY = input.pointerY;

    const contentsChanged =
      input.caliberId !== this.caliberId ||
      input.supplies !== this.supplies ||
      input.loaded !== this.loaded ||
      input.pressIndex !== this.pressIndex;

    if (input.pressIndex !== this.pressIndex || input.caliberId !== this.caliberId) {
      this.rebuildPress(input.pressIndex, input.caliberId);
    }
    if (contentsChanged) {
      this.workshop.refreshContents(input.caliberId, input.supplies, input.loaded, input.pressIndex);
      this.caliberId = input.caliberId;
      this.supplies = input.supplies;
      this.loaded = input.loaded;
    }

    if (this.press) {
      animatePress(this.press, input.phase, input.supplies, input.running, input.reducedMotion);
      if (this.press.led) {
        this.press.led.material = input.running ? this.materials.ledOn : this.materials.ledOff;
      }
    }
  }

  render(now: number, input: SceneInput): void {
    this.setInput(input);
    this.rangeFx.update(input.rangeFlash, now, input.caliberId);
    this.updateCamera(input.reducedMotion);
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.renderer.dispose();
    disposeCartridgeCache(this.cache);
    disposeMaterials(this.materials);
    this.wood.dispose();
    this.peg.dispose();
  }

  private rebuildPress(pressIndex: number, caliberId: string): void {
    if (this.press) {
      this.scene.remove(this.press.root);
    }
    this.press = createPressRig(pressIndex, caliberId, this.materials, this.cache);
    this.press.root.position.set(0, 0, 0);
    this.scene.add(this.press.root);
    this.pressIndex = pressIndex;
    void getPressLook(pressIndex);
  }

  private updateCamera(reducedMotion: boolean): void {
    const targetPos = this.cameraMode === "closeup" ? CLOSE_POS : BENCH_POS;
    const targetLook = this.cameraMode === "closeup" ? CLOSE_LOOK : BENCH_LOOK;
    const parallax = reducedMotion ? 0 : 1;
    const desired = targetPos.clone();
    desired.x += this.pointerX * 0.06 * parallax;
    desired.y += this.pointerY * 0.03 * parallax;
    this.camPos.lerp(desired, 0.12);
    this.camLook.lerp(targetLook, 0.12);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }
}
