// 3D 시연 검사: 자세 계산이 말이 되는지, 근육 이름이 모델 구역에 이어지는지, 모든 종목이 2–10컷으로 만들어지는지.
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { DEMO_SPECS } from '../../data/wiki3d';
import { WIKI_ENTRIES } from '../../data/wiki';
import { EXERCISES } from '../exercises';
import { MUSCLES } from '../format';
import { guideOf } from '../guides';
import { cutsOf } from './cuts';
import { buildDemo, buildMuscleDemo, solveStep } from './demo';
import { GROUP_SUBS, SUBS, paintOf, regionsOf, subsOfName, targetsOf, type Sub } from './muscles';
import { Rig, mixPose, type BodyMeta, type Pose3, type Solved } from './solve';

const meta = JSON.parse(readFileSync('public/models/body.meta.json', 'utf8')) as BodyMeta;
const rig = new Rig(meta);
const stand: Pose3 = { torso: 180, armL: { upper: [0, 8], fore: [0, 8] }, armR: { upper: [0, 8], fore: [0, 8] }, legL: { thigh: [0, 2], shin: [0, 0] }, legR: { thigh: [0, 2], shin: [0, 0] } };

describe('3D 모델 표', () => {
  it('뼈·관절·구역이 있다', () => {
    expect(meta.bones.length).toBeGreaterThan(30);
    expect(meta.regions.filter((r) => r.kind === 'muscle').length).toBeGreaterThan(250);
    expect(meta.regions.length).toBeLessThanOrEqual(meta.texWidth);
    for (const k of ['hipL', 'kneeR', 'shoulderL', 'wristR', 'pelvis', 'head']) expect(meta.joints[k], k).toBeDefined();
  });

  it('세부 부위마다 모델 구역이 좌우로 있다', () => {
    for (const [sub, info] of Object.entries(SUBS)) {
      const ids = regionsOf(meta.regions, sub as Sub);
      expect(ids.length, sub).toBeGreaterThanOrEqual(info.regions.length * 2);
      for (const [key] of info.under ?? []) expect(meta.regions.some((r) => r.key.replace(/_muscles?$/, '') === key), `${sub} 덮개 ${key}`).toBe(true);
    }
    for (const m of MUSCLES) expect(GROUP_SUBS[m].length, m).toBeGreaterThan(0);
  });

  it('백과의 근육 이름이 모두 세부 부위로 바뀐다', () => {
    for (const e of WIKI_ENTRIES) for (const n of [...e.muscles.primary, ...e.muscles.synergists, ...e.muscles.stabilizers]) expect(subsOfName(n).length, `${e.id}: ${n}`).toBeGreaterThan(0);
    expect(subsOfName('대흉근 쇄골부(가슴 윗부분)')).toEqual(['pec_clav']);
    expect(subsOfName('상완삼두근 장두')).toEqual(['triceps_long']);
    // 이름이 겹치는 낱말: 비복근(종아리)은 복근이 아니다
    expect(subsOfName('비복근')).toEqual(['gastrocnemius']);
    expect(subsOfName('비복근(약하게)')).toEqual(['gastrocnemius']);
    expect(subsOfName('복근')).toEqual(['rectus_abdominis', 'ext_oblique']);
    expect(buildDemo('calf_raise')!.targets.primary).toContain('gastrocnemius');
    expect(subsOfName('상완이두근')).toEqual(['biceps_long', 'biceps_short']);
  });

  it('이두·삼두는 팔 전체가 아니라 각 근육 구역만 칠한다', () => {
    const t = targetsOf({ primary: ['상완이두근'], synergists: ['상완근'], stabilizers: [] }, 'biceps');
    const { levels } = paintOf(meta.regions, t);
    const keys = [...levels.keys()].map((i) => meta.regions[i]!.key);
    expect(keys.every((k) => /biceps_brachii|brachialis/.test(k))).toBe(true);
    expect(keys.some((k) => /triceps/.test(k))).toBe(false);
    expect(levels.size).toBe(6);
  });

  it('속근육을 강조하면 덮개를 걷는다(덮개가 강조된 근육이면 그대로)', () => {
    const a = paintOf(meta.regions, { primary: ['rhomboids'], synergists: [], stabilizers: [] });
    expect([...a.peel.keys()].some((i) => meta.regions[i]!.key.startsWith('transverse_part_of_trapezius'))).toBe(true);
    const b = paintOf(meta.regions, { primary: ['rhomboids', 'trap_mid', 'trap_lower'], synergists: [], stabilizers: [] });
    expect(b.peel.size).toBe(0);
  });
});

describe('자세 계산', () => {
  it('선 자세: 발이 바닥에 닿고 키가 맞다', () => {
    const s = rig.solve(stand);
    expect(rig.lowest(s)).toBeCloseTo(0, 3);
    expect(s.pt.top!.y).toBeGreaterThan(1.6);
    expect(s.pt.top!.y).toBeLessThan(1.8);
    expect(s.pt.ankleL!.x).toBeGreaterThan(0);
    expect(s.pt.ankleR!.x).toBeLessThan(0);
    expect(Math.abs(s.pt.ankleL!.z + s.pt.ankleR!.z)).toBeLessThan(1e-6);
  });

  it('팔을 앞·위·옆으로 들면 손이 그쪽에 간다', () => {
    const arm = (upper: [number, number], fore: [number, number]) => rig.solve({ ...stand, armL: { upper, fore }, armR: { upper, fore } });
    const fwd = arm([90, 0], [90, 0]);
    expect(fwd.pt.wristL!.z - fwd.pt.shoulderL!.z).toBeGreaterThan(0.45);
    const up = arm([180, 0], [180, 0]);
    expect(up.pt.wristL!.y - up.pt.shoulderL!.y).toBeGreaterThan(0.45);
    const out = arm([0, 90], [0, 90]);
    expect(out.pt.wristL!.x - out.pt.shoulderL!.x).toBeGreaterThan(0.45);
    expect(out.pt.wristR!.x - out.pt.shoulderR!.x).toBeLessThan(-0.45);
  });

  it('스쿼트: 엉덩이가 내려가고 발은 제자리, 무릎은 앞·바깥으로', () => {
    const leg = { thigh: [90, 25] as [number, number], shin: [-28, -9] as [number, number] };
    const s = rig.solve({ ...stand, torso: 144, legL: leg, legR: leg });
    const top = rig.solve(stand);
    expect(s.pt.pelvis!.y).toBeLessThan(top.pt.pelvis!.y - 0.35);
    expect(s.pt.kneeL!.z).toBeGreaterThan(0.1);
    expect(s.pt.kneeL!.x).toBeGreaterThan(top.pt.kneeL!.x + 0.05);
    expect(rig.lowest(s)).toBeCloseTo(0, 3);
    expect(s.pt.heelL!.y).toBeLessThan(0.03);
  });

  it('바로 누우면 등이 바닥 쪽, 가슴이 위', () => {
    const s = rig.solve({ ...stand, torso: -90, legL: { thigh: [90, 2], shin: [90, 0] }, legR: { thigh: [90, 2], shin: [90, 0] } });
    expect(s.pt.chestFront!.y).toBeGreaterThan(s.pt.backUpperL!.y + 0.1);
    expect(s.pt.head!.z).toBeLessThan(s.pt.pelvis!.z);
  });

  it('reach: 손목이 준 자리에 간다', () => {
    const arm = { upper: [0, 0] as [number, number], fore: [0, 0] as [number, number], reach: [0.3, 0.1, 0.3] as [number, number, number] };
    const s = rig.solve({ ...stand, armL: arm, armR: arm });
    const want = s.pt.chest!.clone().add(new Vector3(0.3, 0.1, 0.3));
    expect(s.pt.wristL!.distanceTo(want)).toBeLessThan(0.01);
  });

  it('두 자세 사이를 섞으면 중간이 나온다', () => {
    const b: Pose3 = { ...stand, torso: 140 };
    expect(mixPose(stand, b, 0.5).torso).toBe(160);
    expect(mixPose(stand, b, 0).torso).toBe(180);
  });
});

describe('종목 시연', () => {
  it('모든 종목이 2–10컷으로 만들어지고, 컷마다 제목·설명이 있다', () => {
    for (const ex of EXERCISES) {
      const d = buildDemo(ex.id)!;
      expect(d, ex.id).toBeTruthy();
      expect(d.steps.length, ex.id).toBeGreaterThanOrEqual(2);
      expect(d.steps.length, ex.id).toBeLessThanOrEqual(10);
      expect(d.targets.primary.length, ex.id).toBeGreaterThan(0);
      for (const s of d.steps) {
        expect(s.title.trim(), ex.id).not.toBe('');
        expect(s.text.trim(), `${ex.id}: ${s.title}`).not.toBe('');
        for (const f of s.focus) expect(SUBS[f], `${ex.id}: ${f}`).toBeDefined();
      }
    }
  });

  it('모든 컷의 자세가 계산되고 몸이 바닥 아래로 내려가지 않는다', () => {
    for (const ex of EXERCISES) {
      const d = buildDemo(ex.id)!;
      let first: Solved | undefined;
      for (const st of d.steps) {
        const s = solveStep(rig, st.pose, st.gear, first);
        first ??= s;
        for (const [k, p] of Object.entries(s.pt)) expect(Number.isFinite(p.x + p.y + p.z), `${ex.id} ${st.title} ${k}`).toBe(true);
        // 누운 자세에서 엉덩이·등 살이 눌리는 만큼(4cm)은 허용한다
        expect(rig.lowest(s), `${ex.id}: ${st.title}`).toBeGreaterThan(-0.04);
        expect(s.pt.top!.y, `${ex.id}: ${st.title}`).toBeLessThan(2.9);
      }
    }
  });

  it('손수 짠 컷은 3개 이상이고 절차 DB의 준비·동작 문장을 모두 담는다', () => {
    for (const [id, spec] of Object.entries(DEMO_SPECS)) {
      const g = guideOf(id)!;
      expect(g, id).toBeTruthy();
      expect(spec.steps.length, id).toBeGreaterThanOrEqual(3);
      expect(spec.steps.length, id).toBeLessThanOrEqual(10);
      const used = { setup: new Set<number>(), cue: new Set<number>() };
      for (const s of spec.steps) {
        if (typeof s.text === 'string') continue;
        if ('setup' in s.text) {
          expect(g.setup[s.text.setup], `${id} setup ${s.text.setup}`).toBeDefined();
          used.setup.add(s.text.setup);
        } else {
          expect(g.cues[s.text.cue], `${id} cue ${s.text.cue}`).toBeDefined();
          used.cue.add(s.text.cue);
        }
      }
      expect(used.setup.size, `${id}: 준비 문장`).toBe(g.setup.length);
      expect(used.cue.size, `${id}: 동작 문장`).toBe(g.cues.length);
    }
  });

  it('스쿼트·데드리프트·벤치프레스는 컷이 9개 이상이고 세 시점의 점검표가 있다', () => {
    for (const id of ['squat', 'deadlift', 'bench']) {
      const d = buildDemo(id)!;
      expect(d.authored).toBe(true);
      expect(d.steps.length, id).toBeGreaterThanOrEqual(9);
      expect(d.checks.length, id).toBeGreaterThanOrEqual(3);
      expect(new Set(d.steps.map((s) => s.view)).size, id).toBeGreaterThanOrEqual(3);
    }
  });

  it('근육 카테고리마다 부위 지도가 만들어진다', () => {
    for (const m of MUSCLES) {
      const d = buildMuscleDemo(m);
      expect(d.steps.length).toBeGreaterThanOrEqual(2);
      expect(d.targets.primary).toEqual(GROUP_SUBS[m]);
    }
  });

  it('백과 화면용 컷 글(cuts.ts)은 시연과 같고, three.js 를 불러오지 않는다', () => {
    for (const ex of EXERCISES) {
      const d = buildDemo(ex.id)!;
      const c = cutsOf(ex.id);
      if (!d.authored) {
        expect(c, ex.id).toBeNull();
        continue;
      }
      expect(c!.map((x) => [x.title, x.text, x.check]), ex.id).toEqual(d.steps.map((x) => [x.title, x.text, x.check]));
    }
    // 백과 목록·상세 글은 three.js 없이 열려야 한다(3D 카드만 따로 받음)
    const src = readFileSync('src/lib/body3d/cuts.ts', 'utf8');
    const valueImports = src.split(/\r?\n/).filter((l) => /^import (?!type)/.test(l));
    expect(valueImports.some((l) => /'three'|\.\/(solve|gear|viewer|stage|demo)'/.test(l))).toBe(false);
  });
});
