// 글자 인식(OCR) 결과에서 인바디 결과지 수치를 찾는다. 엔진과 상관없는 순수 로직이라 테스트로 고정한다.
//
// 방법
// 1. 단어들을 세로 위치로 묶어 "행"을 만든다(표의 칸이 엔진에서 따로 잡혀도 같은 행으로 모은다).
// 2. 행 글자를 공백 없이 이어 붙여 항목 이름(체중·Weight 등)을 찾는다.
// 3. 이름 오른쪽의 숫자 중, 괄호 안 정상 범위(34.0~41.6)·그래프 눈금(55 70 85 100…)이 아닌 첫 측정값을 고른다.
//    같은 행에 없으면(앱 화면처럼 이름 아래에 값이 있으면) 바로 아래 행에서 찾는다.
// 읽은 값은 inbodyFields.decideApply 가 항목 간 관계로 다시 검사하므로, 여기서는 확실한 것만 고른다.
import { FIELD, type FieldKey } from '../inbodyFields';

export interface OcrWord {
  text: string;
  bbox: { x0: number; y0: number; x1: number; y1: number };
  /** 인식 엔진이 정한 줄 번호. 엔진은 기울어진 사진에서도 줄을 제대로 나누므로 있으면 이것을 쓴다 */
  line?: number;
}

export interface ParsedSheet {
  values: Partial<Record<FieldKey, number>>;
  date: string | null;
  heightCm: number | null;
  /** 찾은 항목 이름 수. 2개 미만이면 결과지가 아닌 것으로 본다 */
  labelsFound: number;
}

/** 항목 이름(공백 없이, 소문자). 앞에 있을수록 먼저 찾는다 — 긴 이름이 짧은 이름을 가리지 않게 */
const LABELS: [FieldKey, string[]][] = [
  ['smm', ['골격근량', 'skeletalmusclemass', 'smm']],
  ['fatMass', ['체지방량', 'bodyfatmass']],
  ['pbf', ['체지방률', 'percentbodyfat', 'pbf']],
  ['ffm', ['제지방량', 'fatfreemass']],
  ['bodyWater', ['체수분', 'totalbodywater', 'tbw']],
  ['protein', ['단백질', 'protein']],
  ['minerals', ['무기질', 'minerals', 'mineral']],
  ['bmr', ['기초대사량', 'basalmetabolicrate', 'bmr']],
  ['whr', ['복부지방률', 'waist-hipratio', 'waisthipratio', 'whr']],
  ['visceral', ['내장지방레벨', 'visceralfatlevel']],
  ['score', ['인바디점수', 'inbodyscore']],
  ['weight', ['체중', 'weight']],
];

/** 이름 앞뒤에 이 글자가 붙어 있으면 다른 항목이다(예: 적정체중, 체중조절, 부위별체지방) */
const HANGUL = /[가-힣]/;

const compact = (s: string) => s.replace(/\s+/g, '').toLowerCase();

/** OCR이 숫자 자리에서 흔히 헷갈리는 글자를 고친다(O→0, l→1, 쉼표 소수점) */
function normalizeNumberText(t: string): string {
  return t
    .replace(/(?<=\d)[oO](?=\d|\b)/g, '0')
    .replace(/(?<=\d)[lI|](?=\d)/g, '1')
    .replace(/(\d),(\d)/g, '$1.$2');
}

interface Row {
  words: OcrWord[];
  y: number;
  h: number;
}

const cy = (w: OcrWord) => (w.bbox.y0 + w.bbox.y1) / 2;

function finishRows(groups: OcrWord[][], medianH: number): Row[] {
  return groups
    .map((ws) => {
      ws.sort((a, b) => a.bbox.x0 - b.bbox.x0);
      return { words: ws, y: ws.reduce((a, w) => a + cy(w), 0) / ws.length, h: medianH };
    })
    .sort((a, b) => a.y - b.y);
}

/**
 * 단어를 행으로 묶는다.
 * - 엔진의 줄 번호가 있으면 그 줄을 쓰고, 옆으로 나란히 떨어진 줄(표의 칸이 따로 잡힌 경우)만 합친다.
 * - 없으면 세로 위치가 가까운 단어끼리 묶는다.
 */
function groupRows(words: OcrWord[]): Row[] {
  const list = words.filter((w) => w.text.trim());
  const heights = list.map((w) => w.bbox.y1 - w.bbox.y0).sort((a, b) => a - b);
  const medianH = heights[Math.floor(heights.length / 2)] ?? 10;

  if (list.length && list.every((w) => w.line !== undefined)) {
    const byLine = new Map<number, OcrWord[]>();
    for (const w of list) byLine.set(w.line!, [...(byLine.get(w.line!) ?? []), w]);
    const lines = [...byLine.values()].map((ws) => ({
      ws,
      x0: Math.min(...ws.map((w) => w.bbox.x0)),
      x1: Math.max(...ws.map((w) => w.bbox.x1)),
      y0: Math.min(...ws.map((w) => w.bbox.y0)),
      y1: Math.max(...ws.map((w) => w.bbox.y1)),
    }));
    const merged: typeof lines = [];
    for (const l of lines.sort((a, b) => a.x0 - b.x0)) {
      const side = merged.find((m) => {
        const overlap = Math.min(m.y1, l.y1) - Math.max(m.y0, l.y0);
        return l.x0 >= m.x1 && overlap > 0.6 * Math.min(m.y1 - m.y0, l.y1 - l.y0);
      });
      if (side) {
        side.ws.push(...l.ws);
        side.x1 = Math.max(side.x1, l.x1);
        side.y0 = Math.min(side.y0, l.y0);
        side.y1 = Math.max(side.y1, l.y1);
      } else merged.push({ ...l, ws: [...l.ws] });
    }
    return finishRows(
      merged.map((m) => m.ws),
      medianH,
    );
  }

  const groups: { ws: OcrWord[]; y: number }[] = [];
  for (const w of [...list].sort((a, b) => cy(a) - cy(b))) {
    const g = groups.find((r) => Math.abs(r.y - cy(w)) < medianH * 0.6);
    if (g) {
      g.ws.push(w);
      g.y = (g.y * (g.ws.length - 1) + cy(w)) / g.ws.length;
    } else groups.push({ ws: [w], y: cy(w) });
  }
  return finishRows(
    groups.map((g) => g.ws),
    medianH,
  );
}

interface NumberToken {
  value: number;
  hasDecimal: boolean;
  x: number;
}

/**
 * 행의 단어들(라벨 오른쪽)에서 측정값 후보 숫자를 뽑는다. 괄호 안 값·정상 범위(~, -)는 뺀다.
 * 괄호는 그 단어 안에서만 본다: 단위 "(L)" 을 "(47" 로 잘못 읽어도 뒤의 측정값을 삼키지 않게.
 * 범위가 두 단어로 갈라진 경우("(55.6~" "68.0)")만 다음 단어까지 괄호로 본다.
 */
function numbersIn(words: OcrWord[]): NumberToken[] {
  const out: NumberToken[] = [];
  let carry = false;
  for (const w of words) {
    const t = normalizeNumberText(w.text);
    const inParen = carry || t.startsWith('(') || t.endsWith(')');
    carry = t.startsWith('(') && !t.includes(')') && /[~～-]$/.test(t);
    const isRange = /\d\s*[~～]\s*\d|\d\s*-\s*\d/.test(t) || /^[~～]/.test(t) || /[~～]$/.test(t);
    if (inParen || isRange) continue;
    for (const m of t.matchAll(/\d+(?:\.\d+)?/g)) out.push({ value: Number(m[0]), hasDecimal: m[0].includes('.'), x: w.bbox.x0 });
  }
  return out;
}

/**
 * 55 70 85 100 115, 0.0 5.0 10.0 15.0 처럼 같은 간격으로 3개 이상 이어지는 숫자는 그래프 눈금으로 보고 뺀다.
 * 측정값이 우연히 다음 눈금과 같으면 함께 빠지는데, 그때는 값을 못 읽은 것으로 처리돼 입력 칸 확인으로 넘어간다.
 */
function dropScale(nums: NumberToken[]): NumberToken[] {
  const scale = new Set<NumberToken>();
  for (let i = 0; i + 2 < nums.length; i++) {
    const d1 = nums[i + 1]!.value - nums[i]!.value;
    const d2 = nums[i + 2]!.value - nums[i + 1]!.value;
    if (d1 > 0 && Math.abs(d1 - d2) < 1e-6) [nums[i]!, nums[i + 1]!, nums[i + 2]!].forEach((n) => scale.add(n));
  }
  return nums.filter((n) => !scale.has(n));
}

function pickValue(key: FieldKey, nums: NumberToken[]): number | null {
  const def = FIELD[key];
  const [lo, hi] = def.range;
  const inRange = dropScale(nums).filter((n) => n.value >= lo && n.value <= hi);
  if (!inRange.length) return null;
  // kg·L·% 항목은 결과지에 소수점 한 자리로 찍힌다. 소수가 있으면 그것을 먼저 고른다.
  if (!def.integer) {
    const dec = inRange.find((n) => n.hasDecimal);
    if (dec) return dec.value;
  }
  return inRange[0]!.value;
}

/** 글자 하나가 다르면 같은 이름으로 볼 수 있는 항목. 체지방량·제지방량·체지방률은 서로 한 글자 차이라 뺀다. */
const FUZZY_OK = new Set(['골격근량', '체수분', '단백질', '무기질', '기초대사량', '복부지방률', '내장지방레벨', '인바디점수']);

const sameOrOneOff = (a: string, b: string, fuzzy: boolean) => {
  if (a === b) return true;
  if (!fuzzy || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && ++diff > 1) return false;
  return true;
};

/**
 * 행 글자에서 이름을 찾아, 이름이 끝나는 단어 위치를 돌려준다. 다른 한글이 붙어 있으면 다른 항목으로 보고 건너뛴다.
 * fuzzy 면 글자 하나가 잘못 읽힌 것도 받아들인다(꼴격근량 → 골격근량).
 */
function findLabel(row: Row, alias: string, fuzzy = false): number | null {
  const chars: { ch: string; wi: number }[] = [];
  row.words.forEach((w, wi) => {
    for (const ch of compact(w.text)) chars.push({ ch, wi });
  });
  const text = chars.map((c) => c.ch).join('');
  const isHangulAlias = HANGUL.test(alias);
  const allowFuzzy = fuzzy && FUZZY_OK.has(alias);
  for (let at = 0; at + alias.length <= text.length; at++) {
    if (!sameOrOneOff(text.slice(at, at + alias.length), alias, allowFuzzy)) continue;
    const before = text[at - 1] ?? '';
    const after = text[at + alias.length] ?? '';
    const glued = isHangulAlias ? HANGUL.test(before) || HANGUL.test(after) : /[a-z]/.test(before) || /[a-z]/.test(after);
    if (!glued) return chars[at + alias.length - 1]!.wi;
  }
  return null;
}

export function parseSheet(words: OcrWord[]): ParsedSheet {
  const rows = groupRows(words);
  const values: Partial<Record<FieldKey, number>> = {};
  const used = new Set<string>();
  let labelsFound = 0;

  // 정확히 맞는 이름으로 먼저 찾고, 못 찾은 항목만 한 글자 차이까지 허용해 다시 찾는다
  for (const fuzzy of [false, true])
  for (const [key, aliases] of LABELS) {
    for (let ri = 0; ri < rows.length && values[key] === undefined; ri++) {
      const row = rows[ri]!;
      for (const alias of aliases) {
        const wi = findLabel(row, alias, fuzzy);
        if (wi === null) continue;
        // 한 행에서 같은 단어를 두 항목이 쓰지 않게(예: "체지방량" 행을 "체중"이 다시 잡지 않게)
        const tag = `${ri}:${wi}`;
        if (used.has(tag)) continue;
        labelsFound++;
        const labelWord = row.words[wi]!;
        let v = pickValue(key, numbersIn(row.words.slice(wi + 1)));
        if (v === null) {
          // 앱 화면처럼 값이 이름 아래에 있으면 다음 행에서, 이름과 가로로 겹치는 단어만 본다
          const next = rows[ri + 1];
          if (next && next.y - row.y < row.h * 3) {
            const below = next.words.filter((w) => w.bbox.x1 >= labelWord.bbox.x0 - row.h * 2 && w.bbox.x0 <= labelWord.bbox.x1 + row.h * 8);
            v = pickValue(key, numbersIn(below));
          }
        }
        if (v !== null) {
          values[key] = v;
          used.add(tag);
        }
        break;
      }
    }
  }

  const all = rows.map((r) => r.words.map((w) => w.text).join(' ')).join('\n');
  return { values, date: findDate(all), heightCm: findHeight(rows), labelsFound };
}

/** 2026.11.12 / 2026-11-12 / 2026/11/12 / 2026년 11월 12일 */
export function findDate(text: string): string | null {
  const m = /(20\d{2})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/.exec(text);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function findHeight(rows: Row[]): number | null {
  for (const row of rows) {
    for (const alias of ['신장', '키', 'height']) {
      const wi = findLabel(row, alias);
      if (wi === null) continue;
      const n = numbersIn(row.words.slice(wi + 1)).find((x) => x.value >= 120 && x.value <= 220);
      if (n) return n.value;
    }
  }
  return null;
}
