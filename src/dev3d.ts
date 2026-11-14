// 개발용 점검 화면. 예) /dev3d.html?ex=squat&step=2&view=side  또는  /dev3d.html?ex=squat&sheet=1 (모든 컷을 한 장에)
import { buildDemo, type View } from './lib/body3d/demo';
import { DemoStage } from './lib/body3d/stage';

const q = new URLSearchParams(location.search);
if (q.get('ui')) {
  // 실제 화면 구성요소(Body3D)를 그대로 띄운다
  await import('./styles.css');
  const { createElement } = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { default: Body3D } = await import('./components/Body3D');
  const root = document.getElementById('host')!;
  root.style.cssText = 'width:auto;height:auto;max-width:' + (q.get('mw') ?? '430') + 'px;margin:0 auto;padding:12px';
  createRoot(root).render(createElement(Body3D, q.get('muscle') ? { muscle: q.get('muscle') as never, name: q.get('muscle')!, fallback: 'fallback' } : { id: q.get('ex') ?? 'squat', name: q.get('ex') ?? 'squat', fallback: 'fallback' }));
  await new Promise(() => {});
}
const host = document.getElementById('host')!;
const dark = !!q.get('dark');
if (dark) document.body.style.background = '#000';
if (q.get('thumbs')) {
  // 목록용 작은 그림: 종목은 대표 컷 하나, 'm:근육'은 근육 지도. 결과는 <pre id="thumbs"> 에 JSON 으로 낸다(tools/model/thumbs.py 가 받아 저장)
  const { buildMuscleDemo } = await import('./lib/body3d/demo');
  host.style.cssText = 'width:560px;height:600px;position:absolute;left:-2000px';
  const st = new DemoStage(host, { dark: false });
  await st.load();
  const out: Record<string, string> = {};
  for (const tid of q.get('ids')!.split(',')) {
    const d = tid.startsWith('m:') ? buildMuscleDemo(tid.slice(2) as never) : buildDemo(tid);
    if (!d) continue;
    st.setDemo(d);
    // 대표 컷: 짚는 근육이 가장 많은 동작 컷(같으면 뒤쪽), 근육 지도는 첫 컷
    let pick = 0;
    if (!tid.startsWith('m:')) {
      let best = -1;
      d.steps.forEach((s, i) => {
        const score = s.focus.length * 2 + (s.kind === 'move' ? 3 : 0) + (s.view === 'quarter' || s.view === 'rear' ? 2 : s.view === 'top' ? -4 : 0);
        if (score > best) {
          best = score;
          pick = i;
        }
      });
    }
    const imgs = await st.thumbs(Number(q.get('w') ?? 360), Number(q.get('h') ?? 360));
    out[tid] = imgs[pick]!;
  }
  const pre = document.createElement('pre');
  pre.id = 'thumbs';
  pre.textContent = JSON.stringify(out);
  document.body.replaceChildren(pre);
  document.title = 'ready';
  await new Promise(() => {});
}
if (q.get('all')) {
  // 여러 종목의 컷을 한 장에: ?all=1&from=0&n=12
  const { WIKI_ENTRIES } = await import('./data/wiki');
  const ids = q.get('ids') ? q.get('ids')!.split(',') : WIKI_ENTRIES.map((e) => e.id).slice(Number(q.get('from') ?? 0), Number(q.get('from') ?? 0) + Number(q.get('n') ?? 12));
  host.style.cssText = 'width:560px;height:600px;position:absolute;left:-2000px';
  const st = new DemoStage(host, { dark });
  await st.load();
  const wrap = document.createElement('div');
  wrap.style.cssText = 'font:11px sans-serif';
  document.body.append(wrap);
  for (const eid of ids) {
    const d = buildDemo(eid);
    if (!d) continue;
    st.setDemo(d);
    const imgs = await st.thumbs(Number(q.get('w') ?? 150), Number(q.get('h') ?? 165));
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;border-bottom:1px solid #ccc';
    const cap = document.createElement('b');
    cap.textContent = `${eid}${d.authored ? ' *' : ''}`;
    cap.style.cssText = 'width:80px;word-break:break-all';
    row.append(cap);
    imgs.forEach((src, i) => {
      const f = document.createElement('figure');
      f.style.cssText = 'margin:0;position:relative';
      const im = new Image();
      im.src = src;
      const c = document.createElement('figcaption');
      c.textContent = `${i + 1} ${d.steps[i]!.title.slice(0, 10)} [${(d.steps[i]!.view ?? 'q').slice(0, 2)}]`;
      c.style.cssText = 'position:absolute;left:2px;bottom:0;background:#fffc';
      f.append(im, c);
      row.append(f);
    });
    wrap.append(row);
  }
  document.title = 'ready';
  await new Promise(() => {});
}
const id = q.get('ex') ?? 'squat';
let demo = buildDemo(id);
if (!demo) throw new Error('없는 종목');
if (q.get('pose')) {
  // 자세 하나를 바로 시험: ?pose={...Pose3}&gear=[...]
  const base = demo.steps[0]!;
  demo = { ...demo, steps: [{ ...base, title: 'pose', pose: JSON.parse(q.get('pose')!), gear: q.get('gear') ? JSON.parse(q.get('gear')!) : [] }] };
}
if (q.get('info')) {
  // 컷마다 주요 기준점 좌표(m)를 글로 낸다: 손·발·엉덩이 높이 맞출 때 씀
  const { loadBodyAssets } = await import('./lib/body3d/viewer');
  const { Rig } = await import('./lib/body3d/solve');
  const { solveStep } = await import('./lib/body3d/demo');
  const rig = new Rig((await loadBodyAssets()).meta);
  const f = (p: { x: number; y: number; z: number }) => `[${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}]`;
  let first;
  const lines: string[] = [];
  for (const [i, st] of demo.steps.entries()) {
    const s = solveStep(rig, st.pose, st.gear, first);
    first ??= s;
    const keys = (q.get('pts') ?? 'gripL,gripR,wristL,elbowL,shoulderL,pelvis,kneeL,ankleL,heelL,toeL,top,chestFront,backLow').split(',');
    lines.push(`${i + 1} ${st.title}: ` + keys.map((k) => `${k}${f(s.pt[k]!)}`).join(' '));
  }
  const pre = document.createElement('pre');
  pre.id = 'info';
  pre.textContent = lines.join('\n');
  document.body.replaceChildren(pre);
  document.title = 'ready';
  await new Promise(() => {});
}
const stage = new DemoStage(host, { dark });
stage.autoView = !q.get('view');
await stage.load();
stage.setDemo(demo, Number(q.get('step') ?? 0));
if (q.get('view')) stage.setView(q.get('view') as View, false);
if (q.get('sheet')) {
  const imgs = await stage.thumbs(Number(q.get('w') ?? 300), Number(q.get('h') ?? 340));
  host.remove();
  const wrap = document.createElement('div');
  wrap.style.cssText = 'display:flex;flex-wrap:wrap;font:12px sans-serif';
  imgs.forEach((src, i) => {
    const f = document.createElement('figure');
    f.style.cssText = 'margin:0;border:1px solid #ddd';
    const im = new Image();
    im.src = src;
    const c = document.createElement('figcaption');
    c.textContent = `${i + 1}. ${demo.steps[i]!.title} [${demo.steps[i]!.view ?? 'quarter'}]`;
    c.style.cssText = 'padding:2px 4px;max-width:300px';
    f.append(im, c);
    wrap.append(f);
  });
  document.body.append(wrap);
}
document.title = 'ready';
