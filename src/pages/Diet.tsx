// 식단 기록: 날짜를 골라 끼니별 음식을 직접 넣고 고친다. 하루 목표는 인바디 추천값에서 시작해 직접 조정한다.
import { ask } from '../components/Dialog';
import { useMemo, useState } from 'react';
import { MacroBars } from '../components/MacroBars';
import { Card, Field, NumberInput, Stat, num } from '../components/ui';
import { useDerived } from '../lib/derived';
import {
  amountText,
  copyMeals,
  customFromEntry,
  dayTotals,
  effectiveTargets,
  entryFromCustom,
  entryFromFood,
  fillCarbs,
  itemCount,
  macroKcal,
  mealTotals,
  mealsFromPlan,
  newDay,
  previousDay,
  recommendedTargets,
  sameTargets,
  scaleBase,
  targetNotes,
  templateFromDay,
  weekAverage,
  withAmount,
} from '../lib/diet';
import { addDays, isoDate, longDate, shortDate, uid } from '../lib/format';
import { FOODS, PLAN_COUNT, dayPlan } from '../lib/nutrition';
import { actions } from '../lib/store';
import type { CustomFood, DietDay, DietMeal, FoodEntry, MacroTargets, Nutrients } from '../lib/types';

const n0 = (v: number) => Math.round(v).toLocaleString('ko-KR');
const r1 = (v: number) => Math.round(v * 10) / 10;
const str = (v: number) => String(r1(v));

/** 날짜 주소: #/diet?date=2026-11-14 */
const readDate = () => {
  const m = location.hash.match(/date=(\d{4}-\d{2}-\d{2})/);
  return m && m[1]! <= isoDate() ? m[1]! : isoDate();
};

// ───────── 하루 목표 ─────────

function TargetsCard({ targets, recommended, custom, ctx }: { targets: MacroTargets | null; recommended: MacroTargets | null; custom: boolean; ctx: { weightKg: number; youth: boolean; tdee: number } | null }) {
  const [edit, setEdit] = useState<Record<keyof MacroTargets, string> | null>(null);
  if (!targets || !recommended || !ctx) {
    return (
      <Card title="하루 목표" sub="인바디를 입력하면 추천 목표가 생깁니다">
        <a className="btn block sm" href="#/inbody">
          인바디 입력하기
        </a>
      </Card>
    );
  }
  const toForm = (t: MacroTargets) => ({ kcal: String(t.kcal), carbG: String(t.carbG), proteinG: String(t.proteinG), fatG: String(t.fatG) });
  const parsed: MacroTargets | null = edit
    ? (() => {
        const v = { kcal: num(edit.kcal), carbG: num(edit.carbG), proteinG: num(edit.proteinG), fatG: num(edit.fatG) };
        return Object.values(v).every((x) => Number.isFinite(x) && x >= 0) ? { kcal: Math.round(v.kcal), carbG: Math.round(v.carbG), proteinG: Math.round(v.proteinG), fatG: Math.round(v.fatG) } : null;
      })()
    : null;
  const shown = parsed ?? targets;
  const notes = targetNotes(shown, ctx);
  const sum = macroKcal(shown);
  const perKg = ctx.weightKg > 0 ? r1(shown.proteinG / ctx.weightKg) : 0;
  const fatPct = shown.kcal > 0 ? Math.round(((shown.fatG * 9) / shown.kcal) * 100) : 0;

  return (
    <Card
      title="하루 목표"
      sub={custom ? '직접 정한 목표' : '최신 인바디 기준 추천값'}
      action={
        !edit && (
          <button className="btn sm" onClick={() => setEdit(toForm(targets))}>
            목표 바꾸기
          </button>
        )
      }
    >
      {edit ? (
        <div className="stack" style={{ gap: 10 }}>
          <div className="form-grid">
            <Field label="열량">
              <NumberInput value={edit.kcal} onChange={(v) => setEdit({ ...edit, kcal: v })} unit="kcal" />
            </Field>
            <Field label="탄수화물">
              <NumberInput value={edit.carbG} onChange={(v) => setEdit({ ...edit, carbG: v })} unit="g" />
            </Field>
            <Field label="단백질">
              <NumberInput value={edit.proteinG} onChange={(v) => setEdit({ ...edit, proteinG: v })} unit="g" />
            </Field>
            <Field label="지방">
              <NumberInput value={edit.fatG} onChange={(v) => setEdit({ ...edit, fatG: v })} unit="g" />
            </Field>
          </div>
          {parsed ? (
            <p className="small dim" aria-live="polite">
              탄단지 합계 {n0(sum)}kcal (탄수화물 {n0(parsed.carbG * 4)} + 단백질 {n0(parsed.proteinG * 4)} + 지방 {n0(parsed.fatG * 9)}, 1g당 4·4·9kcal) · 단백질 체중 1kg당 {perKg}g · 지방 {fatPct}%
            </p>
          ) : (
            <div className="notice error">네 칸 모두 0 이상의 숫자를 넣어 주세요.</div>
          )}
          <div className="row wrap" style={{ gap: 6 }}>
            <button className="btn sm" disabled={!parsed} onClick={() => parsed && setEdit(toForm(fillCarbs(parsed)))}>
              탄수화물로 열량 맞추기
            </button>
            <button className="btn sm" disabled={!parsed} onClick={() => parsed && setEdit(toForm({ ...parsed, kcal: Math.round(macroKcal(parsed)) }))}>
              열량을 탄단지 합계로
            </button>
            <button className="btn sm ghost" onClick={() => setEdit(toForm(recommended))}>
              인바디 추천값 넣기
            </button>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button
              className="btn primary grow"
              disabled={!parsed}
              onClick={() => {
                if (!parsed) return;
                actions.setDietTargets(sameTargets(parsed, recommended) ? null : parsed);
                setEdit(null);
              }}
            >
              목표 저장
            </button>
            <button className="btn grow" onClick={() => setEdit(null)}>
              취소
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="stats four">
            <Stat label="열량" value={n0(targets.kcal)} unit="kcal" />
            <Stat label="탄수화물" value={targets.carbG} unit="g" />
            <Stat label="단백질" value={targets.proteinG} unit="g" />
            <Stat label="지방" value={targets.fatG} unit="g" />
          </div>
          <p className="tiny muted" style={{ marginTop: 8 }}>
            탄단지 합계 {n0(sum)}kcal · 단백질 체중 1kg당 {perKg}g · 지방 {fatPct}%
            {custom && ` · 인바디 추천 ${n0(recommended.kcal)}kcal, 탄 ${recommended.carbG}g · 단 ${recommended.proteinG}g · 지 ${recommended.fatG}g`}
          </p>
          {custom && (
            <button className="btn sm ghost" style={{ marginTop: 6 }} onClick={() => actions.setDietTargets(null)}>
              인바디 추천값으로 되돌리기
            </button>
          )}
        </>
      )}
      {notes.length > 0 && (
        <ul className="list small" style={{ marginTop: 10 }} aria-live="polite">
          {notes.map((n) => (
            <li key={n.text} className="verdict">
              <span className={`dot ${n.level === 'warn' ? 'warn' : 'good'}`} aria-hidden />
              <span>
                <b>{n.level === 'warn' ? '주의 ' : '안내 '}</b>
                {n.text}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

// ───────── 음식 입력 ─────────

type Form = { name: string; amount: string; unit: string; kcal: string; carb: string; protein: string; fat: string };
const FIELDS: { key: keyof Nutrients; label: string; unit: string }[] = [
  { key: 'kcal', label: '열량', unit: 'kcal' },
  { key: 'carb', label: '탄수화물', unit: 'g' },
  { key: 'protein', label: '단백질', unit: 'g' },
  { key: 'fat', label: '지방', unit: 'g' },
];

function EntryForm({ initial, myFoods, onSave, onCancel }: { initial?: FoodEntry; myFoods: CustomFood[]; onSave: (e: FoodEntry, saveMine: boolean) => void; onCancel: () => void }) {
  const [form, setForm] = useState<Form>(() =>
    initial
      ? { name: initial.name, amount: str(initial.amount), unit: initial.unit, kcal: str(initial.kcal), carb: str(initial.carb), protein: str(initial.protein), fat: str(initial.fat) }
      : { name: '', amount: '', unit: 'g', kcal: '', carb: '', protein: '', fat: '' },
  );
  const [base, setBase] = useState(initial?.base);
  const [pick, setPick] = useState('');
  const [mine, setMine] = useState(false);
  const [error, setError] = useState('');

  const fill = (e: FoodEntry) => {
    setForm({ name: e.name, amount: str(e.amount), unit: e.unit, kcal: str(e.kcal), carb: str(e.carb), protein: str(e.protein), fat: str(e.fat) });
    setBase(e.base);
  };
  const choose = (v: string) => {
    setPick(v);
    if (v.startsWith('food:')) {
      const f = FOODS.find((x) => `food:${x.id}` === v)!;
      fill(entryFromFood(f, f.unitG ? 1 : 100));
    } else if (v.startsWith('mine:')) {
      const f = myFoods.find((x) => `mine:${x.id}` === v)!;
      fill(entryFromCustom(f));
    } else setBase(undefined);
  };
  const setAmount = (v: string) => {
    const a = num(v);
    if (base && Number.isFinite(a)) {
      const s = scaleBase(base, a);
      setForm({ ...form, amount: v, kcal: str(s.kcal), carb: str(s.carb), protein: str(s.protein), fat: str(s.fat) });
    } else setForm({ ...form, amount: v });
  };
  // 영양값을 직접 고치면 기준값도 같이 고쳐서, 이후 양을 바꿔도 고친 값이 비례해 따라간다
  const setNutrient = (key: keyof Nutrients, v: string) => {
    setForm({ ...form, [key]: v });
    const a = num(form.amount);
    const x = num(v);
    if (base && a > 0 && Number.isFinite(x)) setBase({ ...base, [key]: (x * base.amount) / a });
  };

  const macros = { carb: num(form.carb) || 0, protein: num(form.protein) || 0, fat: num(form.fat) || 0 };
  const fromMacros = macroKcal({ carbG: macros.carb, proteinG: macros.protein, fatG: macros.fat });

  const save = () => {
    const name = form.name.trim();
    const amount = form.amount.trim() ? num(form.amount) : 1;
    const kcal = form.kcal.trim() ? num(form.kcal) : fromMacros;
    if (!name) return setError('음식 이름을 넣어 주세요.');
    if (!Number.isFinite(amount) || amount < 0) return setError('양은 0 이상의 숫자로 넣어 주세요.');
    if (![kcal, macros.carb, macros.protein, macros.fat].every((x) => Number.isFinite(x) && x >= 0)) return setError('열량과 탄단지는 0 이상의 숫자로 넣어 주세요.');
    const entry: FoodEntry = {
      id: initial?.id ?? uid(),
      name,
      amount,
      unit: form.unit.trim() || '인분',
      kcal: Math.round(kcal),
      carb: r1(macros.carb),
      protein: r1(macros.protein),
      fat: r1(macros.fat),
      ...(base && amount > 0 ? { base } : {}),
    };
    onSave(entry, mine);
  };

  return (
    <div className="entry-form stack" style={{ gap: 10 }}>
      <Field label="음식 고르기 (고르면 양에 따라 자동 계산)">
        <select className="select" value={pick} onChange={(e) => choose(e.target.value)}>
          <option value="">직접 입력</option>
          {myFoods.length > 0 && (
            <optgroup label="내 음식">
              {myFoods.map((f) => (
                <option key={f.id} value={`mine:${f.id}`}>
                  {f.name} ({amountText(f)} {n0(f.kcal)}kcal)
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label="기본 음식">
            {FOODS.map((f) => (
              <option key={f.id} value={`food:${f.id}`}>
                {f.name}
              </option>
            ))}
          </optgroup>
        </select>
      </Field>
      <Field label="이름">
        <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="예: 김치찌개" maxLength={40} />
      </Field>
      <div className="form-grid">
        <Field label="양">
          <NumberInput value={form.amount} onChange={setAmount} placeholder="1" />
        </Field>
        <Field label="단위">
          <input className="input" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="g, 개, 인분" maxLength={10} />
        </Field>
        {FIELDS.map((f) => (
          <Field key={f.key} label={f.label}>
            <NumberInput value={form[f.key]} onChange={(v) => setNutrient(f.key, v)} unit={f.unit} placeholder={f.key === 'kcal' ? String(Math.round(fromMacros)) : '0'} />
          </Field>
        ))}
      </div>
      <p className="tiny muted">
        {base ? '양을 바꾸면 열량·탄단지가 비례해 바뀝니다. ' : ''}열량을 비워 두면 탄단지로 계산합니다(지금 {n0(fromMacros)}kcal).
      </p>
      <label className="row small" style={{ gap: 8, cursor: 'pointer' }}>
        <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} />
        내 음식으로 저장 (다음에 골라 쓰기)
      </label>
      {error && (
        <div className="notice error" role="alert">
          {error}
        </div>
      )}
      <div className="row" style={{ gap: 8 }}>
        <button className="btn primary grow" onClick={save}>
          {initial ? '수정 저장' : '이 음식 추가'}
        </button>
        <button className="btn grow" onClick={onCancel}>
          취소
        </button>
      </div>
    </div>
  );
}

// ───────── 끼니 ─────────

function MealCard({ meal, myFoods, onChange, onRemove }: { meal: DietMeal; myFoods: CustomFood[]; onChange: (m: DietMeal) => void; onRemove: () => void }) {
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [rename, setRename] = useState<string | null>(null);
  const t = mealTotals(meal);
  const saveEntry = (e: FoodEntry, mine: boolean) => {
    onChange({ ...meal, items: meal.items.some((x) => x.id === e.id) ? meal.items.map((x) => (x.id === e.id ? e : x)) : [...meal.items, e] });
    if (mine) actions.saveMyFood(customFromEntry(e));
    setEditing(null);
  };
  return (
    <Card
      title={
        rename !== null ? (
          <span className="row" style={{ gap: 6 }}>
            <input className="input" style={{ height: 34, fontSize: 15 }} value={rename} onChange={(e) => setRename(e.target.value)} aria-label="끼니 이름" maxLength={20} autoFocus />
            <button
              className="btn sm"
              disabled={!rename.trim()}
              onClick={() => {
                onChange({ ...meal, name: rename.trim() });
                setRename(null);
              }}
            >
              확인
            </button>
          </span>
        ) : (
          meal.name
        )
      }
      sub={meal.items.length ? `${n0(t.kcal)}kcal · 탄 ${n0(t.carb)}g · 단 ${n0(t.protein)}g · 지 ${n0(t.fat)}g` : '아직 없음'}
      action={
        rename === null && (
          <div className="row" style={{ gap: 4 }}>
            <button className="btn sm ghost" onClick={() => setRename(meal.name)} aria-label={`${meal.name} 이름 바꾸기`}>
              이름
            </button>
            <button
              className="btn sm ghost"
              aria-label={`${meal.name} 끼니 삭제`}
              onClick={async () => {
                if (meal.items.length && !(await ask(`${meal.name}에 음식 ${meal.items.length}개가 있습니다. 끼니를 지울까요?`, { confirm: '지우기', danger: true }))) return;
                onRemove();
              }}
            >
              삭제
            </button>
          </div>
        )
      }
    >
      {meal.items.length > 0 && (
        <ul className="list">
          {meal.items.map((e) =>
            editing === e.id ? (
              <li key={e.id}>
                <EntryForm initial={e} myFoods={myFoods} onSave={saveEntry} onCancel={() => setEditing(null)} />
              </li>
            ) : (
              <li key={e.id} className="food-item">
                <div className="info">
                  <div>
                    {e.name} <span className="small muted">{amountText(e)}</span>
                  </div>
                  <div className="tiny muted">
                    {n0(e.kcal)}kcal · 탄 {r1(e.carb)} · 단 {r1(e.protein)} · 지 {r1(e.fat)}g
                  </div>
                </div>
                <div className="tools">
                  {e.base && (
                    <div className="row" style={{ gap: 2 }}>
                      <button className="icon-btn" aria-label={`${e.name} 양 줄이기`} disabled={e.amount <= 0} onClick={() => onChange({ ...meal, items: meal.items.map((x) => (x.id === e.id ? withAmount(x, Math.max(0, x.amount - (x.base!.amount >= 100 ? 10 : 1))) : x)) })}>
                        −
                      </button>
                      <button className="icon-btn" aria-label={`${e.name} 양 늘리기`} onClick={() => onChange({ ...meal, items: meal.items.map((x) => (x.id === e.id ? withAmount(x, x.amount + (x.base!.amount >= 100 ? 10 : 1)) : x)) })}>
                        +
                      </button>
                    </div>
                  )}
                  <button className="btn sm ghost" aria-label={`${e.name} 수정`} onClick={() => setEditing(e.id)}>
                    수정
                  </button>
                  <button className="btn sm ghost" aria-label={`${e.name} 삭제`} onClick={() => onChange({ ...meal, items: meal.items.filter((x) => x.id !== e.id) })}>
                    삭제
                  </button>
                </div>
              </li>
            ),
          )}
        </ul>
      )}
      {editing === 'new' ? (
        <div style={{ marginTop: meal.items.length ? 12 : 0 }}>
          <EntryForm myFoods={myFoods} onSave={saveEntry} onCancel={() => setEditing(null)} />
        </div>
      ) : (
        <button className="btn block sm" style={{ marginTop: meal.items.length ? 10 : 0 }} onClick={() => setEditing('new')} aria-label={`${meal.name}에 음식 추가`}>
          + 음식 추가
        </button>
      )}
    </Card>
  );
}

// ───────── 화면 ─────────

export default function Diet() {
  const { data, latest, analysis } = useDerived();
  const today = isoDate();
  const [date, setDateState] = useState(readDate);
  const [mealName, setMealName] = useState('');
  const [tplName, setTplName] = useState('');
  const [variant, setVariant] = useState(0);
  const [msg, setMsg] = useState('');
  const days = useMemo(() => data.diet ?? [], [data.diet]);
  const myFoods = data.myFoods ?? [];
  const templates = data.dietTemplates ?? [];
  const saved = days.find((d) => d.date === date) ?? null;
  // 저장 전 빈 날은 날짜마다 같은 id 를 쓴다
  const blank = useMemo(() => newDay(date), [date]);
  const day: DietDay = saved ?? blank;

  const recommended = analysis ? recommendedTargets(analysis) : null;
  const targets = effectiveTargets(data.dietTargets, analysis);
  const total = dayTotals(day);
  const week = weekAverage(days, date);
  const prev = previousDay(days, date);
  const count = itemCount(day);

  const setDate = (d: string) => {
    if (!d || d > today) return;
    setDateState(d);
    setMsg('');
    history.replaceState(null, '', `#/diet?date=${d}`);
  };
  const save = (meals: DietMeal[]) => actions.saveDietDay({ ...day, meals });
  const replaceWith = async (meals: DietMeal[], what: string) => {
    if (count > 0 && !(await ask(`${longDate(date)} 기록을 ${what}(으)로 바꿀까요? 지금 적은 음식 ${count}개는 사라집니다.`, { confirm: '바꾸기' }))) return;
    save(meals);
    setMsg(`${what}을(를) 불러왔습니다. 양과 음식을 자유롭게 고치세요.`);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>식단 기록</h1>
          <p>
            {date === today ? '오늘' : longDate(date)} · 음식 {count}개 · {n0(total.kcal)}kcal
          </p>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button className="icon-btn" aria-label="전날" onClick={() => setDate(addDays(date, -1))}>
            ‹
          </button>
          <input className="input" style={{ width: 150, height: 38, fontSize: 14 }} type="date" value={date} max={today} aria-label="식단 날짜" onChange={(e) => setDate(e.target.value)} />
          <button className="icon-btn" aria-label="다음 날" disabled={date >= today} onClick={() => setDate(addDays(date, 1))}>
            ›
          </button>
          {date !== today && (
            <button className="btn sm" onClick={() => setDate(today)}>
              오늘
            </button>
          )}
        </div>
      </div>
      <a className="btn sm ghost" style={{ alignSelf: 'flex-start', marginBottom: 8 }} href="#/guide?tab=diet">
        식단 가이드 보기 ›
      </a>

      <div className="cols">
        <div className="stack">
          <Card title={`${date === today ? '오늘' : shortDate(date)} 합계`} sub={targets ? `목표까지 ${n0(Math.max(0, targets.kcal - total.kcal))}kcal 남음` : '목표가 없어 합계만 보여 줍니다'}>
            <MacroBars total={total} targets={targets} />
          </Card>

          {day.meals.map((m) => (
            <MealCard key={m.id} meal={m} myFoods={myFoods} onChange={(next) => save(day.meals.map((x) => (x.id === m.id ? next : x)))} onRemove={() => save(day.meals.filter((x) => x.id !== m.id))} />
          ))}

          <Card title="끼니 추가">
            <div className="row" style={{ gap: 8 }}>
              <input className="input grow" value={mealName} onChange={(e) => setMealName(e.target.value)} placeholder="예: 야식, 운동 후" aria-label="새 끼니 이름" maxLength={20} />
              <button
                className="btn"
                disabled={!mealName.trim()}
                onClick={() => {
                  save([...day.meals, { id: uid(), name: mealName.trim(), items: [] }]);
                  setMealName('');
                }}
              >
                추가
              </button>
            </div>
          </Card>
        </div>

        <div className="stack">
          <TargetsCard targets={targets} recommended={recommended} custom={!!data.dietTargets} ctx={latest && analysis ? { weightKg: latest.weight, youth: analysis.youth, tdee: analysis.tdee } : null} />

          <Card title="최근 7일 평균" sub={week.days ? `${shortDate(addDays(date, -6))}–${shortDate(date)} 중 기록한 ${week.days}일` : '이 기간에 기록이 없습니다'}>
            {week.days > 0 && <MacroBars total={week.avg} targets={targets} />}
          </Card>

          <Card title="불러오기" sub="불러온 뒤에도 끼니·음식·양을 고칠 수 있습니다">
            <div className="stack" style={{ gap: 8 }}>
              {msg && (
                <div className="notice" role="status">
                  {msg}
                </div>
              )}
              <button className="btn block" disabled={!prev} onClick={() => prev && replaceWith(copyMeals(prev.meals), `${shortDate(prev.date)} 식단`)}>
                {prev ? `지난 식단 불러오기 (${shortDate(prev.date)})` : '불러올 지난 식단이 없습니다'}
              </button>
              {targets && (
                <div className="row" style={{ gap: 8 }}>
                  <button className="btn grow" onClick={() => replaceWith(mealsFromPlan(dayPlan(targets.kcal, targets.proteinG, variant)), `식단 예시 ${variant + 1}`)}>
                    식단 예시 {variant + 1} 불러오기
                  </button>
                  <button className="btn" onClick={() => setVariant((variant + 1) % PLAN_COUNT)} aria-label="다른 식단 예시 고르기">
                    다른 예시
                  </button>
                </div>
              )}
              {templates.length > 0 && (
                <ul className="list" style={{ marginTop: 4 }}>
                  {templates.map((t) => {
                    const tt = dayTotals({ id: t.id, date, meals: t.meals });
                    return (
                      <li key={t.id} className="row between" style={{ gap: 8 }}>
                        <div className="grow" style={{ minWidth: 0 }}>
                          <div>{t.name}</div>
                          <div className="tiny muted">
                            {t.meals.length}끼 · {n0(tt.kcal)}kcal · 단백질 {n0(tt.protein)}g
                          </div>
                        </div>
                        <button className="btn sm" onClick={() => replaceWith(copyMeals(t.meals), `내 식단 '${t.name}'`)}>
                          불러오기
                        </button>
                        <button className="btn sm ghost" aria-label={`${t.name} 템플릿 삭제`} onClick={async () => (await ask(`내 식단 '${t.name}'을(를) 지울까요?`, { confirm: '지우기', danger: true })) && actions.deleteDietTemplate(t.id)}>
                          삭제
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <hr className="hr" />
              <div className="row" style={{ gap: 8 }}>
                <input className="input grow" value={tplName} onChange={(e) => setTplName(e.target.value)} placeholder="예: 평일 식단" aria-label="내 식단 이름" maxLength={30} />
                <button
                  className="btn"
                  disabled={!tplName.trim() || count === 0}
                  onClick={() => {
                    actions.saveDietTemplate(templateFromDay(tplName, day));
                    setMsg(`내 식단 '${tplName.trim()}'으로 저장했습니다.`);
                    setTplName('');
                  }}
                >
                  내 식단으로 저장
                </button>
              </div>
            </div>
          </Card>

          <Card title="내 음식" sub={myFoods.length ? `${myFoods.length}개 · 음식 추가에서 골라 씁니다` : '음식을 추가할 때 "내 음식으로 저장"을 고르면 여기에 모입니다'}>
            {myFoods.length > 0 && (
              <ul className="list">
                {myFoods.map((f) => (
                  <li key={f.id} className="row between" style={{ gap: 8 }}>
                    <div className="grow" style={{ minWidth: 0 }}>
                      <div>
                        {f.name} <span className="small muted">{amountText(f)}</span>
                      </div>
                      <div className="tiny muted">
                        {n0(f.kcal)}kcal · 탄 {r1(f.carb)} · 단 {r1(f.protein)} · 지 {r1(f.fat)}g
                      </div>
                    </div>
                    <button className="btn sm ghost" aria-label={`내 음식 ${f.name} 삭제`} onClick={() => actions.deleteMyFood(f.id)}>
                      삭제
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <p className="tiny muted">기본 음식 영양값은 국가표준식품성분표 등의 근사치입니다. 열량은 탄수화물·단백질 1g당 4kcal, 지방 9kcal로 계산합니다.</p>
        </div>
      </div>
    </>
  );
}
