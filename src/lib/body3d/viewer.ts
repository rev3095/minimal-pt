// 3D 인체 뷰어. 근육이 갈래마다 나뉜 모델 하나를 불러 자세를 입히고, 근육 구역을 색으로 강조하고, 카메라를 돌려 볼 수 있게 한다.
// 모델: public/models/body.glb (Z-Anatomy · BodyParts3D, CC BY-SA 4.0 — docs/MODEL3D.md)
import {
  AmbientLight,
  Bone,
  CircleGeometry,
  Color,
  DataTexture,
  DirectionalLight,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  NearestFilter,
  PCFSoftShadowMap,
  PerspectiveCamera,
  RGBAFormat,
  SRGBColorSpace,
  Scene,
  ShadowMaterial,
  Skeleton,
  SkinnedMesh,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { Rig, type BodyMeta, type Solved } from './solve';

export type ViewName = 'front' | 'side' | 'back' | 'quarter' | 'rear' | 'top' | 'sideL';

/** 강조 단계: 1 주동근, 2 협응근, 3 안정근 */
export type Level = 0 | 1 | 2 | 3;

export interface Theme {
  dark: boolean;
}

const VIEW_DIR: Record<ViewName, [number, number, number]> = {
  front: [0, 0.1, 1],
  side: [-1, 0.1, 0.02],
  sideL: [1, 0.1, 0.02],
  back: [0, 0.1, -1],
  quarter: [-0.66, 0.3, 0.75],
  rear: [-0.7, 0.32, -0.72],
  top: [-0.02, 1, 0.25],
};

const PALETTE = {
  light: { muscle: '#b9aaa3', tendon: '#e9e3da', bone: '#ddd6c6', cartilage: '#cfd3d2', teeth: '#f1eee6', shadow: 0.16 },
  dark: { muscle: '#8d817c', tendon: '#c9c3ba', bone: '#b9b2a2', cartilage: '#a9adac', teeth: '#d8d5cd', shadow: 0.5 },
};
/** [힘살, 힘줄] 색 */
const LEVEL_COLOR: Record<Exclude<Level, 0>, [string, string]> = {
  1: ['#d8141c', '#f3b3a8'],
  2: ['#ef7f5e', '#f6d2c2'],
  3: ['#d6a391', '#eadcd2'],
};

/** 구역 색 표의 줄: 힘살 / 힘줄(glTF 는 UV 세로가 뒤집혀 있다) */
const BELLY = 1;
const TENDON = 0;

let assets: Promise<{ scene: Object3D; meta: BodyMeta }> | null = null;
// claude.ai 아티팩트는 .glb 같은 바이너리 파일을 내보내지 않아, 그 빌드에서만 모델을 base64 글자 파일로 싣는다(scripts/build-artifact.mjs)
async function loadModel(loader: GLTFLoader, base: string) {
  if (!import.meta.env.VITE_ARTIFACT) return loader.loadAsync(`${base}models/body.glb`);
  const text = await fetch(`${base}models/body.glb.b64.txt`).then((r) => r.text());
  const bytes = Uint8Array.from(atob(text.trim()), (c) => c.charCodeAt(0));
  return loader.parseAsync(bytes.buffer, `${base}models/`);
}

/** 모델과 표를 한 번만 받는다 */
export function loadBodyAssets(base = import.meta.env.BASE_URL): Promise<{ scene: Object3D; meta: BodyMeta }> {
  assets ??= (async () => {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const [gltf, meta] = await Promise.all([loadModel(loader, base), fetch(`${base}models/body.meta.json`).then((r) => r.json() as Promise<BodyMeta>)]);
    return { scene: gltf.scene, meta };
  })();
  assets.catch(() => (assets = null));
  return assets;
}

export class BodyViewer {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(30, 1, 0.05, 50);
  readonly renderer: WebGLRenderer;
  readonly controls: OrbitControls;
  readonly gear = new Group();
  rig!: Rig;
  meta!: BodyMeta;
  private body!: SkinnedMesh;
  private bones: Bone[] = [];
  private tex!: DataTexture;
  private glow!: DataTexture;
  private levels = new Uint8Array(512);
  private focus = new Uint8Array(512);
  /** 0 그대로, 1 힘줄만 숨김, 2 전부 숨김 */
  private peel = new Uint8Array(512);
  private theme: Theme;
  private key = new DirectionalLight(0xffffff, 2.4);
  private ground!: Mesh;
  private raf = 0;
  private dirty = true;
  private pulse = false;
  private ro: ResizeObserver;
  private disposed = false;
  /** 화면을 다시 그리기 직전에 부른다(영상 시연) */
  onFrame: ((t: number) => void) | null = null;
  /** 그리기 직전(카메라가 정해진 뒤) */
  onBeforeRender: (() => void) | null = null;

  constructor(
    private host: HTMLElement,
    theme: Theme,
  ) {
    this.theme = theme;
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap;
    this.renderer.setClearColor(0x000000, 0);
    const el = this.renderer.domElement;
    el.style.display = 'block';
    el.style.width = '100%';
    el.style.height = '100%';
    el.style.touchAction = 'none';
    host.appendChild(el);

    this.scene.add(new HemisphereLight(0xffffff, 0x8a8580, 1.15), new AmbientLight(0xffffff, 0.25));
    this.key.position.set(1.6, 3.2, 2.6);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    const sc = this.key.shadow.camera;
    sc.left = -1.6;
    sc.right = 1.6;
    sc.top = 2.4;
    sc.bottom = -0.6;
    sc.near = 0.5;
    sc.far = 9;
    this.key.shadow.bias = -0.0015;
    this.key.shadow.normalBias = 0.02;
    this.key.shadow.radius = 6;
    const fill = new DirectionalLight(0xffffff, 0.9);
    fill.position.set(-2.2, 1.4, -1.8);
    const rim = new DirectionalLight(0xffffff, 0.7);
    rim.position.set(0.5, 2.2, -3);
    this.scene.add(this.key, this.key.target, fill, rim, this.gear);

    this.controls = new OrbitControls(this.camera, el);
    this.controls.enablePan = false;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.minDistance = 1.2;
    this.controls.maxDistance = 9;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.addEventListener('change', () => this.invalidate());

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.resize();
  }

  async load(): Promise<void> {
    const { scene, meta } = await loadBodyAssets();
    if (this.disposed) return;
    this.meta = meta;
    this.rig = new Rig(meta);
    let src: SkinnedMesh | null = null;
    scene.traverse((o) => {
      if ((o as SkinnedMesh).isSkinnedMesh) src = o as SkinnedMesh;
    });
    if (!src) throw new Error('모델에 스킨 메시가 없습니다');
    const from = src as SkinnedMesh;
    // 뼈는 모두 한 층에 두고, 회전·위치를 자세 계산기가 직접 준다
    const group = new Group();
    this.bones = from.skeleton.bones.map((b) => {
      const nb = new Bone();
      nb.name = b.name;
      group.add(nb);
      return nb;
    });
    // 압축하면서 정점 좌표가 정수로 바뀌었으므로, 원래 좌표로 되돌리는 행렬을 쉬는 자세의 스킨 행렬에서 얻는다
    scene.updateMatrixWorld(true);
    const unpack = from.skeleton.bones[0]!.matrixWorld.clone().multiply(from.skeleton.boneInverses[0]!);
    const inverses = this.bones.map((b) => new Matrix4().makeTranslation(this.rig.head(b.name).clone().negate()).multiply(unpack));
    const n = meta.texWidth;
    this.tex = new DataTexture(new Uint8Array(n * 2 * 4), n, 2, RGBAFormat);
    this.tex.colorSpace = SRGBColorSpace;
    this.glow = new DataTexture(new Uint8Array(n * 2 * 4), n, 2, RGBAFormat);
    this.glow.colorSpace = SRGBColorSpace;
    for (const t of [this.tex, this.glow]) {
      t.magFilter = NearestFilter;
      t.minFilter = NearestFilter;
      t.generateMipmaps = false;
      t.flipY = false;
    }
    const mat = new MeshStandardMaterial({ map: this.tex, emissiveMap: this.glow, emissive: new Color(0xffffff), emissiveIntensity: 1, roughness: 0.58, metalness: 0.02, alphaTest: 0.5 });
    this.body = new SkinnedMesh(from.geometry, mat);
    this.body.frustumCulled = false;
    this.body.castShadow = true;
    this.body.receiveShadow = true;
    group.add(this.body);
    this.body.bind(new Skeleton(this.bones, inverses), new Matrix4());
    this.scene.add(group);

    this.ground = new Mesh(new CircleGeometry(3.2, 48), new ShadowMaterial({ opacity: PALETTE[this.theme.dark ? 'dark' : 'light'].shadow }));
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);
    this.paint();
    this.loop();
  }

  setTheme(theme: Theme) {
    this.theme = theme;
    if (!this.tex) return;
    (this.ground.material as ShadowMaterial).opacity = PALETTE[theme.dark ? 'dark' : 'light'].shadow;
    this.paint();
  }

  /** 구역 번호 → 강조 단계. focus 는 지금 단계에서 특히 짚는 구역(빛남) */
  setHighlight(levels: Map<number, Level>, focus: Iterable<number> = [], peel?: Map<number, 'all' | 'tendon'>) {
    this.levels.fill(0);
    this.focus.fill(0);
    this.peel.fill(0);
    if (peel) for (const [i, how] of peel) this.peel[i] = how === 'all' ? 2 : 1;
    for (const [i, l] of levels) this.levels[i] = l;
    let any = false;
    for (const i of focus) {
      this.focus[i] = 1;
      any = true;
    }
    this.pulse = any;
    this.paint();
  }

  private paint(glowAmount = 0.5) {
    if (!this.tex) return;
    const pal = PALETTE[this.theme.dark ? 'dark' : 'light'];
    const n = this.meta.texWidth;
    const d = this.tex.image.data as Uint8Array;
    const g = this.glow.image.data as Uint8Array;
    const c = new Color();
    const put = (arr: Uint8Array, i: number, row: number, hex: string, k = 1) => {
      c.set(hex);
      const o = (row * n + i) * 4;
      // DataTexture + SRGBColorSpace: 바이트는 sRGB 값 그대로
      c.convertLinearToSRGB();
      arr[o] = Math.round(c.r * 255 * k);
      arr[o + 1] = Math.round(c.g * 255 * k);
      arr[o + 2] = Math.round(c.b * 255 * k);
      arr[o + 3] = 255;
    };
    g.fill(0);
    for (const r of this.meta.regions) {
      const lv = this.levels[r.i] as Level;
      if (r.kind === 'bone') {
        put(d, r.i, BELLY, pal.bone);
        put(d, r.i, TENDON, pal.cartilage);
      } else if (r.kind === 'teeth') {
        put(d, r.i, 0, pal.teeth);
        put(d, r.i, 1, pal.teeth);
      } else if (lv) {
        put(d, r.i, BELLY, LEVEL_COLOR[lv][0]);
        put(d, r.i, TENDON, LEVEL_COLOR[lv][1]);
        if (lv === 1) put(g, r.i, BELLY, '#ff2a1f', 0.1);
        if (this.focus[r.i]) put(g, r.i, BELLY, '#ff2a1f', 0.12 + 0.38 * glowAmount);
      } else {
        put(d, r.i, BELLY, pal.muscle);
        put(d, r.i, TENDON, pal.tendon);
        if (this.focus[r.i]) put(g, r.i, BELLY, '#ff2a1f', 0.1 + 0.3 * glowAmount);
      }
    }
    for (const r of this.meta.regions) {
      const pl = this.peel[r.i];
      if (!pl) continue;
      d[(TENDON * n + r.i) * 4 + 3] = 0;
      if (pl === 2) d[(BELLY * n + r.i) * 4 + 3] = 0;
    }
    this.tex.needsUpdate = true;
    this.glow.needsUpdate = true;
    this.invalidate();
  }

  /** 계산된 자세를 모델에 입힌다 */
  apply(s: Solved) {
    for (const b of this.bones) {
      const q = s.rot[b.name];
      const p = s.pos[b.name];
      if (!q || !p) continue;
      b.quaternion.copy(q);
      b.position.copy(p);
    }
    this.invalidate();
  }

  /** 몸(과 기구)이 화면에 들어오게 카메라를 맞춘다 */
  frame(points: Vector3[], view: ViewName = 'quarter', animate = false) {
    const min = new Vector3(Infinity, Infinity, Infinity);
    const max = new Vector3(-Infinity, -Infinity, -Infinity);
    for (const p of points) {
      min.min(p);
      max.max(p);
    }
    min.y = Math.min(min.y, 0);
    const center = min.clone().add(max).multiplyScalar(0.5);
    // 이 시점에서 모든 점이 화면(위아래 버튼 자리를 뺀 안쪽)에 들어오는 가장 가까운 거리
    const fwd = new Vector3(...VIEW_DIR[view]).normalize().negate();
    const right = new Vector3().crossVectors(fwd, new Vector3(0, 1, 0)).normalize();
    const up = new Vector3().crossVectors(right, fwd);
    const ty = Math.tan((this.camera.fov * Math.PI) / 360) * 0.78;
    const tx = Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect * 0.9;
    let dist = 1.2;
    const rel = new Vector3();
    for (const p of points) {
      rel.copy(p).sub(center);
      const depth = -rel.dot(fwd);
      dist = Math.max(dist, Math.abs(rel.dot(right)) / tx + depth, Math.abs(rel.dot(up)) / ty + depth);
    }
    dist += 0.1;
    const dir = new Vector3(...VIEW_DIR[view]).normalize();
    const to = center.clone().addScaledVector(dir, dist);
    this.key.target.position.copy(center);
    this.key.position.copy(center).add(new Vector3(1.4, 3.0, 2.4));
    this.ground.position.set(center.x, 0, center.z);
    if (!animate) {
      this.controls.target.copy(center);
      this.camera.position.copy(to);
      this.controls.update();
      this.invalidate();
      return;
    }
    const from = this.camera.position.clone();
    const t0 = this.controls.target.clone();
    const start = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - start) / 420);
      const e = k * k * (3 - 2 * k);
      // 구면을 따라 돌도록 방향·거리를 따로 섞는다
      const a = from.clone().sub(t0);
      const b = to.clone().sub(center);
      const len = a.length() + (b.length() - a.length()) * e;
      const d = a.normalize().lerp(b.normalize(), e).normalize();
      this.controls.target.copy(t0).lerp(center, e);
      this.camera.position.copy(this.controls.target).addScaledVector(d, len);
      this.controls.update();
      this.invalidate();
      if (k < 1 && !this.disposed) requestAnimationFrame(step);
    };
    step();
  }

  invalidate() {
    this.dirty = true;
  }

  private resize() {
    const w = Math.max(1, this.host.clientWidth);
    const h = Math.max(1, this.host.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.invalidate();
  }

  private loop = () => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const t = performance.now();
    this.onFrame?.(t);
    if (this.pulse) this.paint(0.5 + 0.5 * Math.sin(t / 380));
    this.controls.update();
    if (!this.dirty) return;
    this.dirty = false;
    this.onBeforeRender?.();
    this.renderer.render(this.scene, this.camera);
  };

  /** 지금 화면을 그림으로(단계 컷) */
  snapshot(): string {
    this.onBeforeRender?.();
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.controls.dispose();
    this.gear.clear();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
