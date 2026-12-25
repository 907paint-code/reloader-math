import {
  ACESFilmicToneMapping,
  AmbientLight,
  Color,
  DirectionalLight,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createCartridgeCache, disposeCartridgeCache } from "./cartridge";
import { createBenchMaterials, disposeMaterials } from "./materials";
import { animatePress, createPressRig } from "./presses";
import { createRangeBay } from "./rangeBay";
import { createPegboardTexture, createWoodTexture } from "./textures";
import type { CameraMode, PressRig, SceneInput } from "./types";
import { createWorkshop, type WorkshopRig } from "./workshop";

const BENCH_POS = new Vector3(0.18, 1.06, 1.96);
const BENCH_LOOK = new Vector3(0.02, 0.52, -0.02);
const CLOSE_POS = new Vector3(-0.02, 0.58, 0.92);
const CLOSE_LOOK = new Vector3(-0.06, 0.4, 0.02);
const RANGE_POS = new Vector3(4.38, 1.08, 2.25);
const RANGE_LOOK = new Vector3(4.38, 0.82, -0.12);

export class BenchScene3D {
  readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(42, 1, 0.05, 24);
  private readonly materials;
  private readonly cache = createCartridgeCache();
  private readonly workshop: WorkshopRig;
  private readonly rangeBay;
  private readonly wood;
  private readonly peg;
  private readonly pmrem: PMREMGenerator;
  private press: PressRig | null = null;
  private pressIndex = -1;
  private caliberId = "";
  private supplies = -1;
  private loaded = -1;
  private ownedKey = "";
  private accessoryKey = "";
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
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.setClearColor(new Color(0x1a140e), 1);

    this.pmrem = new PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.scene.environment = this.pmrem.fromScene(room, 0.04).texture;
    room.traverse((child) => {
      const mesh = child as { geometry?: { dispose: () => void }; material?: { dispose: () => void } };
      mesh.geometry?.dispose();
      mesh.material?.dispose();
    });

    this.wood = createWoodTexture();
    this.peg = createPegboardTexture();
    this.materials = createBenchMaterials(this.wood, this.peg);
    this.workshop = createWorkshop(this.materials, this.cache);
    this.rangeBay = createRangeBay(this.materials, this.cache);
    this.scene.add(this.workshop.root);
    this.scene.add(this.rangeBay.root);
    this.scene.background = new Color(0x241c14);

    const hemi = new HemisphereLight(0xffe2c0, 0x2a2218, 0.42);
    this.scene.add(hemi);
    this.scene.add(new AmbientLight(0xfff1dc, 0.12));

    const key = new DirectionalLight(0xffe6c4, 1.15);
    key.position.set(-0.6, 1.8, 0.9);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.2;
    key.shadow.camera.far = 8;
    key.shadow.camera.left = -1.6;
    key.shadow.camera.right = 1.6;
    key.shadow.camera.top = 1.6;
    key.shadow.camera.bottom = -1.2;
    this.scene.add(key);

    const task = new PointLight(0xffe0b0, 2.6, 3.6, 1.4);
    task.position.set(0.05, 1.4, 0.28);
    task.castShadow = true;
    this.scene.add(task);

    const fill = new DirectionalLight(0xc9d8ea, 0.42);
    fill.position.set(0.95, 0.75, 1.15);
    this.scene.add(fill);

    const rim = new DirectionalLight(0x9eb6d4, 0.28);
    rim.position.set(-1.1, 0.6, -0.8);
    this.scene.add(rim);

    const rangeKey = new DirectionalLight(0xfff1d6, 1.05);
    rangeKey.position.set(4.1, 2.1, 1.4);
    this.scene.add(rangeKey);
    const rangeFill = new PointLight(0xd7e4f2, 1.4, 4.2, 1.6);
    rangeFill.position.set(4.4, 1.5, 0.8);
    this.scene.add(rangeFill);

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

    const ownedKey = input.ownedCalibers.join(",");
    const accessoryKey = `${input.accessories.tumbler}|${input.accessories.bulkRack}|${input.accessories.steelRack}`;
    const contentsChanged =
      input.caliberId !== this.caliberId ||
      input.supplies !== this.supplies ||
      input.loaded !== this.loaded ||
      input.pressIndex !== this.pressIndex ||
      ownedKey !== this.ownedKey ||
      accessoryKey !== this.accessoryKey;

    if (input.pressIndex !== this.pressIndex || input.caliberId !== this.caliberId) {
      this.rebuildPress(input.pressIndex, input.caliberId);
    }
    if (contentsChanged) {
      this.workshop.refreshContents(
        input.caliberId,
        input.supplies,
        input.loaded,
        input.pressIndex,
        input.ownedCalibers,
        input.accessories,
      );
      this.caliberId = input.caliberId;
      this.supplies = input.supplies;
      this.loaded = input.loaded;
      this.ownedKey = ownedKey;
      this.accessoryKey = accessoryKey;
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
    this.rangeBay.update(input.rangeFlash, now, input.caliberId, input.accessories.steelRack);
    this.updateCamera(input.reducedMotion);
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.renderer.dispose();
    this.pmrem.dispose();
    this.scene.environment?.dispose();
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
  }

  private updateCamera(reducedMotion: boolean): void {
    const targetPos =
      this.cameraMode === "closeup" ? CLOSE_POS : this.cameraMode === "range" ? RANGE_POS : BENCH_POS;
    const targetLook =
      this.cameraMode === "closeup" ? CLOSE_LOOK : this.cameraMode === "range" ? RANGE_LOOK : BENCH_LOOK;
    const parallax = reducedMotion || this.cameraMode === "range" ? 0 : 1;
    const desired = targetPos.clone();
    desired.x += this.pointerX * 0.06 * parallax;
    desired.y += this.pointerY * 0.03 * parallax;
    if (this.camPos.distanceTo(desired) > 0.85) {
      this.camPos.copy(desired);
      this.camLook.copy(targetLook);
    } else {
      const blend = this.cameraMode === "range" ? 0.2 : 0.14;
      this.camPos.lerp(desired, blend);
      this.camLook.lerp(targetLook, blend);
    }
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }
}
