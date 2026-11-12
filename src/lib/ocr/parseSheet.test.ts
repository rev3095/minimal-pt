import { describe, expect, it } from 'vitest';
import { decideApply } from '../inbodyFields';
import { findDate, parseSheet, type OcrWord } from './parseSheet';

/** 한 행을 단어들로: 각 단어를 왼쪽부터 일정 간격으로 놓는다 */
function row(y: number, ...texts: string[]): OcrWord[] {
  let x = 20;
  return texts.map((text) => {
    const w = { text, bbox: { x0: x, y0: y, x1: x + text.length * 14, y1: y + 20 } };
    x += text.length * 14 + 18;
    return w;
  });
}

// 인쇄된 인바디 결과지(270 계열)를 단순화한 배치
const printed: OcrWord[] = [
  ...row(10, 'InBody', '2026.11.10', '09:12'),
  ...row(40, '신장', '175cm', '연령', '33', '성별', '남성'),
  // 체성분분석 표: 이름, 측정값, (정상 범위)
  ...row(100, '체수분', 'Total', 'Body', 'Water', '(L)', '44.9', '(39.8~48.6)'),
  ...row(130, '단백질', 'Protein', '(kg)', '12.2', '(10.6~13.0)'),
  ...row(160, '무기질', 'Minerals', '(kg)', '4.30', '(3.68~4.50)'),
  ...row(190, '체지방량', 'Body', 'Fat', 'Mass', '(kg)', '14.6', '(9.1~14.5)'),
  // 골격근·지방분석 막대: 눈금 숫자 뒤에 측정값
  ...row(260, '체중', 'Weight', '(kg)', '55', '70', '85', '100', '115', '130', '145', '76.0'),
  ...row(290, '골격근량', 'SMM', '(kg)', '70', '80', '90', '100', '110', '120', '33.0'),
  // 비만분석
  ...row(350, '체지방률', 'PBF', '(%)', '0.0', '5.0', '10.0', '15.0', '20.0', '19.2'),
  // 연구항목
  ...row(420, '제지방량', '61.4', 'kg', '(55.6~68.0)'),
  ...row(450, '기초대사량', '1696', 'kcal', '(1782~2084)'),
  ...row(480, '복부지방률', '0.87', '(0.80~0.90)'),
  ...row(510, '내장지방레벨', '6', '(1~9)'),
  ...row(540, '인바디점수', '80', '/100', '점'),
  // 체중조절 칸: 같은 글자가 들어간 다른 항목은 무시해야 한다
  ...row(600, '적정체중', '72.3', 'kg', '체중조절', '-3.7', 'kg'),
];

describe('결과지 글자에서 수치 찾기', () => {
  it('인쇄 결과지: 괄호 안 정상 범위와 그래프 눈금을 건너뛰고 측정값을 고른다', () => {
    const p = parseSheet(printed);
    expect(p.values).toEqual({
      bodyWater: 44.9,
      protein: 12.2,
      minerals: 4.3,
      fatMass: 14.6,
      weight: 76,
      smm: 33,
      pbf: 19.2,
      ffm: 61.4,
      bmr: 1696,
      whr: 0.87,
      visceral: 6,
      score: 80,
    });
    expect(p.date).toBe('2026-11-10');
    expect(p.heightCm).toBe(175);
    expect(p.labelsFound).toBeGreaterThan(8);
  });

  it('읽은 값은 그대로 바로 저장 조건을 통과한다', () => {
    expect(decideApply(parseSheet(printed).values).ok).toBe(true);
  });

  it('앱 화면: 이름 아래 줄에 있는 값을 읽는다', () => {
    const screenshot: OcrWord[] = [...row(10, '체중'), ...row(40, '76.0kg'), ...row(100, '골격근량'), ...row(130, '33.0kg'), ...row(190, '체지방률'), ...row(220, '19.2%')];
    expect(parseSheet(screenshot).values).toEqual({ weight: 76, smm: 33, pbf: 19.2 });
  });

  it('기울어진 사진: 엔진의 줄 구분을 따르고, 옆으로 떨어진 표 칸만 합친다', () => {
    // 눈금 줄(58 …)과 체중 줄이 기울어 세로로 겹치지만 엔진은 다른 줄로 나눴다
    const ticks = row(749, '58', '70', '85', '100').map((w) => ({ ...w, line: 1 }));
    const weight = row(762, '체중', '(kg)', '~', '76.0').map((w) => ({ ...w, line: 2 }));
    // 표의 이름 칸과 값 칸이 엔진에서 다른 줄로 잡힌 경우
    const name = row(900, '체수분').map((w) => ({ ...w, line: 3 }));
    const value = [{ text: '44.9', bbox: { x0: 400, y0: 901, x1: 450, y1: 921 }, line: 4 }];
    expect(parseSheet([...ticks, ...weight, ...name, ...value]).values).toEqual({ weight: 76, bodyWater: 44.9 });
  });

  it('이름 한 글자를 잘못 읽어도 찾되, 서로 헷갈리는 체지방량·제지방량은 정확히 맞아야 한다', () => {
    expect(parseSheet([...row(10, '꼴격근량', '33.0'), ...row(40, '단백칠', '12.2')]).values).toEqual({ smm: 33, protein: 12.2 });
    // "체지방랑"(량→랑)은 체지방량·제지방량 어느 쪽인지 모르므로 읽지 않는다
    expect(parseSheet([...row(10, '체지방랑', '14.6')]).values).toEqual({});
  });

  it('단위 괄호를 잘못 읽어도("(L)"→"(47") 뒤의 측정값을 놓치지 않고, 갈라진 범위는 뺀다', () => {
    const p = parseSheet([...row(10, '체', '수', '분', '(47', '44.9', '(39.8~48.6)'), ...row(40, '제', '지', '방', '량', '(55.6~', '68.0)', '61.4')]);
    expect(p.values).toEqual({ bodyWater: 44.9, ffm: 61.4 });
  });

  it('흔한 인식 실수(쉼표 소수점, 0 자리의 O)를 고친다', () => {
    const p = parseSheet([...row(10, '체중', '76,0'), ...row(40, '골격근량', '3O.5')]);
    expect(p.values).toEqual({ weight: 76, smm: 30.5 });
  });

  it('결과지가 아닌 사진은 이름을 거의 찾지 못한다', () => {
    const p = parseSheet([...row(10, '오늘', '점심', '메뉴'), ...row(40, '김치찌개', '9000원')]);
    expect(p.labelsFound).toBeLessThan(2);
    expect(p.values).toEqual({});
  });

  it('날짜 표기 여러 가지', () => {
    expect(findDate('측정일 2026년 3월 5일')).toBe('2026-03-05');
    expect(findDate('2026/11/02 10:00')).toBe('2026-11-02');
    expect(findDate('2026.13.40')).toBeNull();
  });
});
