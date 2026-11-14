// 운동 백과 데이터 검사: 모든 종목에 그림·운동법·자극 지점·처방·출처가 있고, 숫자가 앱 규칙과 어긋나지 않는지.
import { describe, expect, it } from 'vitest';
import { MUSCLE_INFO } from '../data/wiki/muscles';
import { kindOf, restFor } from './effort';
import { EXERCISES, exerciseById } from './exercises';
import { bounds, markEllipses, skeleton } from './figure';
import { MUSCLES } from './format';
import { SOURCES } from './sources';
import { PRESCRIPTION } from './volume';
import { ENTRIES, METS, WIKI_ITEMS, calories, itemsOf, prescriptionFor, programsWith, searchWiki, stepsOf, weeklySets } from './wiki';
import { WIKI_SOURCES } from './wikiSources';

const hasSource = (id: string) => SOURCES.some((s) => s.id === id);

describe('운동 백과 데이터', () => {
  it('앱의 모든 종목이 백과에 있고, 백과 종목은 모두 앱 종목이다', () => {
    for (const x of EXERCISES) expect(ENTRIES[x.id], x.id).toBeDefined();
    for (const id of Object.keys(ENTRIES)) expect(exerciseById(id), id).toBeDefined();
    expect(WIKI_ITEMS.length).toBe(EXERCISES.length);
    expect(EXERCISES.length).toBeGreaterThanOrEqual(90);
  });

  it('근육마다 종목이 고르게 있다(4개 이상)', () => {
    for (const m of MUSCLES) expect(itemsOf(m).length, m).toBeGreaterThanOrEqual(4);
  });

  it('종목마다 그림 2장 이상·운동법·자극 지점·호흡·팁·출처가 있다', () => {
    for (const { ex, entry } of WIKI_ITEMS) {
      const id = ex.id;
      expect(entry.poses.length, id).toBeGreaterThanOrEqual(2);
      for (const p of entry.poses) expect(p.label.trim(), id).not.toBe('');
      expect(entry.summary.length, id).toBeGreaterThan(10);
      expect(entry.muscles.primary.length, id).toBeGreaterThan(0);
      expect(entry.feel.trim(), id).not.toBe('');
      expect(entry.breathing.trim(), id).not.toBe('');
      expect(entry.tips.length, id).toBeGreaterThan(0);
      expect(entry.variations.length, id).toBeGreaterThan(0);
      const st = stepsOf(id);
      expect(st.setup.length * st.moves.length * st.mistakes.length, id).toBeGreaterThan(0);
      expect(entry.refs.length, id).toBeGreaterThan(0);
      for (const r of entry.refs) expect(hasSource(r), `${id}:${r}`).toBe(true);
      for (const v of entry.variations) if (v.id) expect(exerciseById(v.id), `${id}→${v.id}`).toBeDefined();
    }
  });

  it('강도는 1–10 정수, 난이도는 1–3, 대표 종목은 강도 7 이상, 단관절 고립 종목은 6 이하', () => {
    for (const { ex, entry } of WIKI_ITEMS) {
      expect(Number.isInteger(entry.intensity) && entry.intensity >= 1 && entry.intensity <= 10, ex.id).toBe(true);
      expect([1, 2, 3], ex.id).toContain(entry.difficulty);
      if (ex.lift) expect(entry.intensity, ex.id).toBeGreaterThanOrEqual(7);
      if (kindOf(ex) === 'isolation' && ex.secondary.length === 0) expect(entry.intensity, ex.id).toBeLessThanOrEqual(6);
    }
  });

  it('시간 종목만 초 단위 권장 시간을 쓴다', () => {
    for (const { ex, entry } of WIKI_ITEMS) {
      if (entry.seconds) expect(ex.timed, ex.id).toBe(true);
      const rows = prescriptionFor(ex.id);
      for (const r of rows) expect(r.reps.endsWith(ex.timed ? '초' : '회'), ex.id).toBe(true);
    }
  });
});

describe('그림', () => {
  it('모든 자세가 계산되고 바닥 아래로 내려가지 않는다', () => {
    const below: string[] = [];
    for (const { ex, entry } of WIKI_ITEMS) {
      const box = bounds(entry.poses);
      expect(Number.isFinite(box.w) && box.w > 20 && box.h > 20, ex.id).toBe(true);
      for (const p of entry.poses) {
        const s = skeleton(p);
        const pts = [s.hip, s.neck, s.headC, ...s.arm.pts, ...s.leg.pts, ...(s.arm2?.pts ?? []), ...(s.leg2?.pts ?? [])];
        for (const q of pts) expect(Number.isFinite(q[0]) && Number.isFinite(q[1]), ex.id).toBe(true);
        const lowest = Math.max(...pts.map((q) => q[1]));
        if (lowest > 6) below.push(`${ex.id} "${p.label}" ${lowest.toFixed(0)}`);
        // 주동근 표시가 그려진다
        expect(markEllipses(s, ex.primary).length, ex.id).toBeGreaterThan(0);
      }
    }
    expect(below).toEqual([]);
  });
});

describe('처방·칼로리가 앱 규칙과 같다', () => {
  it('반복 범위는 volume.ts, 휴식은 effort.ts 와 같다', () => {
    const bench = prescriptionFor('bench');
    expect(bench.find((r) => r.purpose === 'hypertrophy')!.reps).toBe(`${PRESCRIPTION.hypertrophy.compound[0]}–${PRESCRIPTION.hypertrophy.compound[1]}회`);
    expect(bench[0]!.rest).toBe(restFor('bench').label);
    const lat = prescriptionFor('lateral');
    expect(lat.find((r) => r.purpose === 'strength')!.reps).toBe(`${PRESCRIPTION.strength.isolation[0]}–${PRESCRIPTION.strength.isolation[1]}회`);
  });

  it('주간 세트 표는 큰 근육 근비대 중급 10–16세트, 작은 근육은 더 적다', () => {
    const chest = weeklySets('chest').find((r) => r.purpose === 'hypertrophy')!;
    expect(chest.byLevel.intermediate).toBe('10–16');
    const bi = weeklySets('biceps').find((r) => r.purpose === 'hypertrophy')!;
    expect(bi.byLevel.intermediate).toBe('5–11');
  });

  it('칼로리 = MET × 3.5 × 체중 ÷ 200 (분당)', () => {
    const c = calories('bench', 70);
    expect(c.met).toBe(METS.vigorous.met);
    expect(c.per10min).toBe(Math.round(((6 * 3.5 * 70) / 200) * 10));
    // 3세트 × (40초 + 휴식 180초) = 11분
    expect(c.minutes).toBe(11);
    expect(calories('plank', 70).met).toBe(2.8);
  });
});

describe('근육 개요·검색·루틴 연결', () => {
  it('근육마다 해부·기능·팁·출처가 있다', () => {
    for (const m of MUSCLES) {
      const info = MUSCLE_INFO[m];
      expect(info.anatomy.length * info.functions.length * info.tips.length, m).toBeGreaterThan(0);
      for (const r of info.refs) expect(hasSource(r), `${m}:${r}`).toBe(true);
    }
  });

  it('검색은 이름·해부 이름으로 찾고 띄어쓰기를 무시한다', () => {
    expect(searchWiki('스쿼트').some((x) => x.ex.id === 'squat')).toBe(true);
    expect(searchWiki('광배근').some((x) => x.ex.id === 'pullup')).toBe(true);
    expect(searchWiki('벤치 프레스').some((x) => x.ex.id === 'bench')).toBe(true);
    expect(searchWiki('')).toEqual([]);
  });

  it('루틴에 쓰인 종목은 백과에서 루틴으로 이어진다', () => {
    expect(programsWith('squat').length).toBeGreaterThan(0);
  });

  it('백과 근거는 모두 PubMed·DOI·공식 사이트 주소가 있다', () => {
    for (const s of WIKI_SOURCES) expect(/^https:\/\/(pubmed\.ncbi\.nlm\.nih\.gov|doi\.org|pacompendium\.com)\//.test(s.url), s.id).toBe(true);
  });
});
