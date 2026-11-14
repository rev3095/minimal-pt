// 한 종목의 3D 시연 무대: 컷 사이를 부드럽게 넘기고, 이어서 재생하고, 근육 강조·기구·시점을 관리한다.
import type { Vector3 } from 'three';
import { solveStep, type Demo3, type View } from './demo';
import { GearSet, type Gear } from './gear';
import { paintOf, regionsOf, type Sub } from './muscles';
import { mixPose, type Pose3, type Solved } from './solve';
import { BodyViewer, type Theme } from './viewer';

const ease = (k: number) => k * k * (3 - 2 * k);

export class DemoStage {
  readonly viewer: BodyViewer;
  private gear: GearSet;
  private demo: Demo3 | null = null;
  private solved: Solved[] = [];
  private bounds: Vector3[] = [];
  private from: Pose3 | null = null;
  private shown: Pose3 | null = null;
  private shownGear: Gear[] = [];
  private t0 = 0;
  private dur = 0;
  private holdUntil = 0;
  private target = 0;
  private extra: Sub[] = [];
  view: View = 'quarter';
  /** 컷마다 정해 둔 시점으로 카메라를 옮길지 */
  autoView = true;
  index = 0;
  playing = false;
  /** 재생 속도 배율 */
  speed = 1;
  onStep: ((i: number) => void) | null = null;
  onPlay: ((playing: boolean) => void) | null = null;

  constructor(host: HTMLElement, theme: Theme) {
    this.viewer = new BodyViewer(host, theme);
    this.gear = new GearSet(this.viewer.gear);
    this.viewer.onFrame = (t) => this.tick(t);
    this.viewer.onBeforeRender = () => this.gear.fade(this.viewer.camera.position);
  }

  load() {
    return this.viewer.load();
  }

  setDemo(demo: Demo3, start = 0) {
    this.demo = demo;
    this.gear.clear();
    const rig = this.viewer.rig;
    this.solved = [];
    for (const st of demo.steps) this.solved.push(solveStep(rig, st.pose, st.gear, this.solved[0]));
    this.bounds = this.solved.flatMap((s, i) => [...Object.values(s.pt), ...this.gear.points(demo.steps[i]!.gear, s)]);
    this.index = Math.min(start, demo.steps.length - 1);
    this.target = this.index;
    this.from = null;
    this.playing = false;
    this.show(demo.steps[this.index]!.pose, demo.steps[this.index]!.gear);
    this.view = (this.autoView && demo.steps[this.index]!.view) || 'quarter';
    this.viewer.frame(this.bounds, this.view);
    this.paint();
  }

  private show(pose: Pose3, gear: Gear[]) {
    if (!this.demo) return;
    this.shown = pose;
    this.shownGear = gear;
    const s = solveStep(this.viewer.rig, pose, gear, this.solved[0]);
    this.viewer.apply(s);
    this.gear.update(gear, s, this.solved[0]!);
  }

  private paint() {
    if (!this.demo) return;
    const st = this.demo.steps[this.index]!;
    const focus = [...st.focus, ...this.extra];
    const regions = this.viewer.meta.regions;
    const { levels, peel } = paintOf(regions, this.demo.targets, focus);
    this.viewer.setHighlight(levels, focus.flatMap((f) => regionsOf(regions, f)), peel);
  }

  /** 사용자가 고른 근육을 짚어 보인다(빈 배열이면 해제) */
  setFocus(subs: Sub[]) {
    this.extra = subs;
    this.paint();
  }

  setView(v: View, animate = true) {
    this.view = v;
    this.viewer.frame(this.bounds, v, animate);
  }

  /** i번 컷으로 넘어간다 */
  go(i: number, animate = true) {
    if (!this.demo) return;
    const n = this.demo.steps.length;
    const to = ((i % n) + n) % n;
    this.target = to;
    this.index = to;
    const st = this.demo.steps[to]!;
    if (!animate || !this.shown) {
      this.from = null;
      this.show(st.pose, st.gear);
    } else {
      this.from = this.shown;
      this.t0 = performance.now();
      this.dur = (this.playing ? 1150 : 520) / this.speed;
    }
    this.paint();
    if (this.autoView && st.view && st.view !== this.view) this.setView(st.view);
    this.onStep?.(to);
  }

  play() {
    if (!this.demo || this.playing) return;
    this.playing = true;
    this.onPlay?.(true);
    this.holdUntil = performance.now() + 350;
  }

  pause() {
    if (!this.playing) return;
    this.playing = false;
    this.onPlay?.(false);
  }

  private tick(t: number) {
    if (!this.demo) return;
    if (this.from) {
      const st = this.demo.steps[this.target]!;
      const k = Math.min(1, (t - this.t0) / this.dur);
      const pose = k >= 1 ? st.pose : mixPose(this.from, st.pose, ease(k));
      this.show(pose, k < 0.5 ? this.shownGear : st.gear);
      if (k >= 1) {
        this.from = null;
        this.holdUntil = t + 900 / this.speed;
      }
      return;
    }
    if (this.playing && t >= this.holdUntil) this.go(this.index + 1);
  }

  /** 컷마다 작은 그림을 만든다(절차 필름 스트립) */
  async thumbs(w = 220, h = 260): Promise<string[]> {
    if (!this.demo) return [];
    const out: string[] = [];
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    const src = this.viewer.renderer.domElement;
    const keep = { index: this.index, view: this.view };
    const regions = this.viewer.meta.regions;
    for (let i = 0; i < this.demo.steps.length; i++) {
      const st = this.demo.steps[i]!;
      this.show(st.pose, st.gear);
      const { levels, peel } = paintOf(regions, this.demo.targets, st.focus);
      this.viewer.setHighlight(levels, [], peel);
      // 컷 그림은 그 컷의 몸·기구에 맞춰 크게 담는다
      const s = this.solved[i]!;
      this.viewer.frame([...Object.values(s.pt), ...this.gear.points(st.gear, s)], st.view ?? 'quarter');
      this.viewer.snapshot();
      // 가운데를 세로로 긴 비율로 잘라 담는다
      const scale = Math.max(w / src.width, h / src.height);
      const sw = w / scale;
      const sh = h / scale;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, w, h);
      out.push(canvas.toDataURL('image/png'));
    }
    const st = this.demo.steps[keep.index]!;
    this.index = keep.index;
    this.show(st.pose, st.gear);
    this.viewer.frame(this.bounds, keep.view);
    this.paint();
    return out;
  }

  dispose() {
    this.viewer.onFrame = null;
    this.gear.clear();
    this.viewer.dispose();
  }
}
