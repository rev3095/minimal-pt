// @vitest-environment jsdom
// 화면 테스트: 사용자가 누르는 순서대로 핵심 흐름을 확인한다.
// 처음 사용 → 프로필 → 인바디 입력 → 루틴 선택 → 운동 기록 저장, 그리고 샘플 데이터로 주요 화면이 열리는지.
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import App from './App';
import { setAutoConfirm } from './components/Dialog';
import { actions, getState } from './lib/store';

beforeAll(() => {
  // jsdom 에 없는 브라우저 기능
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  window.confirm = vi.fn(() => true);
  // 확인 대화상자는 띄우지 않고 확인으로 처리(대화상자 자체는 Dialog.test.tsx 에서 검사)
  setAutoConfirm(true);
  // 차트가 크기 변화를 지켜볼 때 쓰는데 jsdom 에는 없다
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

afterEach(() => cleanup());

/** 해시 라우팅 이동 */
async function goTo(route: string) {
  await act(async () => {
    location.hash = `#/${route}`;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
}

const user = () => userEvent.setup();

describe('처음 사용하는 흐름', () => {
  it('이름 입력 → 프로필 → 인바디 입력 → 루틴 선택 → 운동 기록 저장', async () => {
    const u = user();
    act(() => actions.signOut());
    render(<App />);

    // 1) 시작: 이름을 넣어야 버튼이 켜진다
    const start = screen.getByRole('button', { name: '이 기기에서 시작하기' });
    expect((start as HTMLButtonElement).disabled).toBe(true);
    await u.type(screen.getByLabelText('이름 또는 닉네임'), '테스트');
    await u.click(start);

    // 2) 프로필
    expect(await screen.findByText('테스트님, 기본 정보를 알려주세요')).toBeTruthy();
    await u.type(screen.getByPlaceholderText('1993'), '1994');
    await u.type(screen.getByPlaceholderText('175'), '176');
    await u.click(screen.getByRole('button', { name: '다음: 인바디 입력' }));

    // 3) 인바디: 첫 측정이라 입력 양식이 바로 열린다. 필수 세 칸만 넣고 저장
    await goTo('inbody');
    const form = await screen.findByText('인바디 입력');
    const card = form.closest('section')!;
    await u.type(within(card).getByLabelText(/^체중/), '75');
    await u.type(within(card).getByLabelText(/^골격근량/), '33');
    await u.type(within(card).getByLabelText(/^체지방량/), '14');
    await u.click(within(card).getByRole('button', { name: '저장' }));
    expect(await screen.findByText('체성분 분석')).toBeTruthy();
    expect(screen.getByText('측정 1회')).toBeTruthy();

    // 4) 루틴: 프로그램 추천이 나오고, 첫 번째로 시작하면 평가가 보인다
    await goTo('routine');
    expect(await screen.findByText('프로그램 선택')).toBeTruthy();
    const startButtons = screen.getAllByRole('button', { name: /이 프로그램으로 시작|보완해서 시작/ });
    await u.click(startButtons[0]!);
    expect(await screen.findByText('루틴 평가')).toBeTruthy();
    expect(screen.getByText('부위별 주간 세트')).toBeTruthy();

    // 5) 기록: 다음 차례 날을 시작하고, 첫 세트 횟수를 적으면 휴식 타이머가 뜬다
    await goTo('log');
    const startCard = (await screen.findByText('운동 시작')).closest('section')!;
    const dayButtons = within(startCard).getAllByRole('button');
    await u.click(dayButtons.find((b) => b.textContent?.includes('다음 차례'))!);
    expect(await screen.findByText(/횟수를 적으면 휴식 타이머가 시작됩니다/)).toBeTruthy();
    const firstExercise = document.querySelector('.cols .card')!;
    const [, repsInput] = within(firstExercise as HTMLElement).getAllByRole('textbox');
    await u.type(repsInput!, '8');
    expect(await screen.findByRole('timer')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: '건너뛰기' }));
    await u.click(screen.getByRole('button', { name: '운동 완료 · 저장' }));
    expect(await screen.findByText('총 1회 기록')).toBeTruthy();
  });
});

describe('샘플 데이터로 주요 화면', () => {
  it('홈·가이드·비교·설정이 열리고 핵심 내용이 보인다', async () => {
    const u = user();
    act(() => actions.signInDemo());
    await goTo('home');
    render(<App />);
    expect(await screen.findByText('샘플 사용자님의 오늘')).toBeTruthy();
    expect(screen.getByText('하루 섭취 가이드')).toBeTruthy();

    await goTo('guide');
    expect(await screen.findByText('하루 목표')).toBeTruthy();
    // 화면이 바뀌면 탭 제목이 바뀌고 초점이 새 화면 제목으로 간다(키보드·화면 낭독기)
    expect(document.title).toBe('가이드 · Minimal PT');
    // 나중에 불러오는 화면이라 초점은 제목이 나타난 뒤 옮겨진다
    await waitFor(() => expect(document.activeElement?.tagName).toBe('H1'));
    expect(screen.getByText('본문으로 건너뛰기')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: '운동 원칙' }));
    expect(await screen.findByText('세트 강도: 실패까지 갈 필요는 없다')).toBeTruthy();
    expect(screen.getByText('청소년(만 19세 미만)')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: '운동 방법' }));
    expect(await screen.findByText('벤치프레스')).toBeTruthy();

    await goTo('compare');
    await waitFor(() => expect(document.querySelector('.page-head h1')?.textContent).toBeTruthy());

    await goTo('settings');
    expect(await screen.findByText('백업 파일 가져오기')).toBeTruthy();
    expect(screen.getByText('운동 알림')).toBeTruthy();
  });

  it('운동 백과: 근육 → 종목 상세(그림·자극 지점·처방·칼로리) → 루틴, 검색', async () => {
    const u = user();
    act(() => actions.signInDemo());
    await goTo('guide');
    render(<App />);
    await u.click(await screen.findByRole('button', { name: '운동 방법' }));
    await u.click(screen.getByRole('link', { name: '운동 백과 열기' }));
    await goTo('wiki');
    expect(await screen.findByRole('heading', { level: 1, name: '운동 백과' })).toBeTruthy();
    expect(document.title).toBe('운동 백과 · Minimal PT');

    await goTo('wiki?m=chest');
    expect(await screen.findByText('주간 볼륨')).toBeTruthy();
    expect(screen.getByText('해부')).toBeTruthy();

    await goTo('wiki?ex=bench');
    expect(await screen.findByRole('heading', { level: 1, name: '벤치프레스' })).toBeTruthy();
    expect(screen.getByRole('img', { name: /벤치프레스 1단계/ })).toBeTruthy();
    expect(screen.getByText('자극 지점')).toBeTruthy();
    expect(screen.getByText('횟수·세트·휴식')).toBeTruthy();
    expect(screen.getByText(/3세트\(약 \d+분\) 약 \d+kcal/)).toBeTruthy();
    expect(screen.getByText('이 종목이 들어간 루틴')).toBeTruthy();

    await goTo('wiki?p=full3');
    expect(await screen.findByText('구성 기준')).toBeTruthy();

    await goTo('wiki');
    await u.type(await screen.findByLabelText('종목·근육 찾기'), '광배근');
    expect(await screen.findByText(/개 찾음/)).toBeTruthy();
    expect(screen.getAllByText('풀업').length).toBeGreaterThan(0);
  });

  it('해외 유명 루틴을 목적에 맞춰 보완해서 시작하면 교대 횟수가 표시된다', async () => {
    const u = user();
    act(() => actions.signInDemo());
    await goTo('routine');
    render(<App />);
    await u.click(await screen.findByRole('button', { name: '프로그램 변경' }));
    await u.click(screen.getByRole('button', { name: /해외 유명 루틴/ }));
    const card = screen.getByText('StrongLifts 5×5').closest('section')!;
    expect(within(card).getByText(/2개 운동일을 주 3회 돌려 가며/)).toBeTruthy();
    await u.click(within(card).getByRole('button', { name: '보완해서 시작' }));
    expect(await screen.findByText('StrongLifts 5×5 · 목적 맞춤')).toBeTruthy();
    expect(screen.getByText(/주 3회 · 2개 운동일 교대/)).toBeTruthy();
  });

  it('루틴 종목의 반복 범위를 고치고, 오늘 운동에 종목을 더해 루틴에 저장한다', async () => {
    const u = user();
    act(() => actions.signInDemo());
    await goTo('routine');
    render(<App />);
    const tools = await screen.findAllByRole('button', { name: / 조정$/ });
    await u.click(tools[0]!);
    const [up] = screen.getAllByRole('button', { name: /최대 회 늘리기$/ });
    await u.click(up!);
    expect(screen.getByRole('combobox', { name: / 교체$/ })).toBeTruthy();

    act(() => actions.setDraft(null));
    await goTo('log');
    const startCard = (await screen.findByText('운동 시작')).closest('section')!;
    await u.click(within(startCard).getAllByRole('button').find((b) => b.textContent?.includes('다음 차례'))!);
    await u.selectOptions(await screen.findByRole('combobox', { name: '오늘 운동에 종목 추가' }), 'plank');
    expect(await screen.findByText(/구성과 다릅니다/)).toBeTruthy();
    await u.click(screen.getByRole('button', { name: '이 구성을 루틴에 저장' }));
    expect(await screen.findByText(/에 저장했습니다/)).toBeTruthy();
    act(() => actions.setDraft(null));
  });

  it('루틴 직접 입력: 글을 붙여 넣고 못 찾은 종목을 고르면 지금 루틴이 되고, 운동 시작에 그 날이 나온다', async () => {
    const u = user();
    act(() => actions.signInDemo());
    act(() => actions.setDraft(null));
    await goTo('routine');
    render(<App />);
    await u.click(await screen.findByRole('button', { name: '프로그램 변경' }));
    await u.click(screen.getByRole('button', { name: '직접 입력' }));
    await u.click(screen.getByLabelText('루틴 글'));
    await u.paste('# 루틴: 내 분할\n[월 상체] 벤치프레스 4x8 / 바벨 로우 4x8-10\n[목 하체]\n스쿼트 5x5\n스미스 머신 스쿼트 3x10\n이상한운동 3x10');
    await u.click(screen.getByRole('button', { name: '읽어 보기' }));

    // 못 찾은 두 종목을 정해야 시작할 수 있다
    expect(screen.getByText(/못 찾은 종목이 2개/)).toBeTruthy();
    expect((screen.getByRole('button', { name: '2개 더 정하기' }) as HTMLButtonElement).disabled).toBe(true);
    const smith = screen.getByRole('combobox', { name: '스미스 머신 스쿼트 종목 고르기' });
    expect(within(smith).getByRole('group', { name: '비슷한 종목' })).toBeTruthy();
    await u.selectOptions(smith, 'squat');
    await u.selectOptions(screen.getByRole('combobox', { name: '이상한운동 종목 고르기' }), 'skip');
    await u.click(screen.getByRole('button', { name: '이 루틴으로 시작' }));

    expect(await screen.findByRole('heading', { name: '내 분할' })).toBeTruthy();
    const r = getState().data.routine!;
    expect(r.days.map((d) => [d.name, d.exercises.map((x) => x.exerciseId)])).toEqual([
      ['월 상체', ['bench', 'bb_row']],
      ['목 하체', ['squat', 'squat']],
    ]);
    // 기존 편집기로 바로 고칠 수 있다
    expect(screen.getAllByRole('button', { name: / 조정$/ }).length).toBe(4);

    await goTo('log');
    const startCard = (await screen.findByText('운동 시작')).closest('section')!;
    expect(within(startCard).getAllByRole('button').some((b) => b.textContent?.includes('월 상체'))).toBe(true);
  });

  it('루틴 내보내기(글 복사·파일)와 파일 가져오기', async () => {
    const u = user();
    act(() => actions.signInDemo());
    await goTo('routine');
    render(<App />);
    const name = getState().data.routine!.name;
    const card = (await screen.findByText('루틴 내보내기·가져오기')).closest('section')!;

    // 글 복사
    const writeText = vi.fn((_text: string) => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await u.click(within(card).getByRole('button', { name: '글로 복사' }));
    expect(await within(card).findByText(/복사했습니다/)).toBeTruthy();
    expect(writeText.mock.calls[0]![0]).toContain(`# 루틴: ${name}`);

    // 파일로 저장: 브라우저 다운로드
    const created: Blob[] = [];
    URL.createObjectURL = vi.fn((b: Blob) => (created.push(b), 'blob:x')) as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await u.click(within(card).getByRole('button', { name: '파일로 저장' }));
    expect(await within(card).findByText('루틴 파일을 내보냈습니다.')).toBeTruthy();
    const json = await created[0]!.text();
    click.mockRestore();

    // 내보낸 파일 이름만 바꿔 다시 가져오기
    await u.click(within(card).getByRole('button', { name: '가져오기' }));
    const file = new File([json.replace(`"name": "${name}"`, '"name": "가져온 루틴"')], 'routine.json', { type: 'application/json' });
    await u.upload(within(card).getByLabelText('루틴 파일 열기'), file);
    expect((await within(card).findByLabelText('루틴 이름') as HTMLInputElement).value).toBe('가져온 루틴');
    await u.click(within(card).getByRole('button', { name: '이 루틴으로 시작' }));
    expect(await screen.findByRole('heading', { name: '가져온 루틴' })).toBeTruthy();

    // 형식이 틀린 파일은 거절하고 루틴은 그대로
    await u.click(within(screen.getByText('루틴 내보내기·가져오기').closest('section')!).getByRole('button', { name: '가져오기' }));
    await u.upload(screen.getByLabelText('루틴 파일 열기'), new File(['{"routine": {"name": 1}}'], 'bad.json', { type: 'application/json' }));
    expect(await screen.findByText(/루틴 형식이 아닙니다/)).toBeTruthy();
    expect(getState().data.routine!.name).toBe('가져온 루틴');
  });

  it('인바디 화면은 사진 판독을 숨기고 직접 입력만 보인다', async () => {
    const u = user();
    act(() => actions.signInDemo());
    await goTo('inbody');
    render(<App />);
    expect(screen.queryByText('사진으로 바로 입력')).toBeNull();
    await u.click(await screen.findByRole('button', { name: '새 측정 입력' }));
    expect(await screen.findByText('골격근·지방분석')).toBeTruthy();
    expect(screen.getByText('부위별 근육분석')).toBeTruthy();
  });
  it('식단 기록: 기본 음식·직접 입력·내 음식, 목표 조정, 끼니 이름, 다른 날·지난 식단 불러오기, 홈 진행률', async () => {
    const u = user();
    act(() => actions.signInDemo());
    await goTo('diet');
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1, name: '식단 기록' })).toBeTruthy();
    expect(document.title).toBe('식단 기록 · Minimal PT');

    // 기본 음식을 고르면 양에 따라 자동 계산된다
    await u.click(screen.getByRole('button', { name: '점심에 음식 추가' }));
    await u.selectOptions(screen.getByRole('combobox', { name: /음식 고르기/ }), 'food:chicken');
    await u.clear(screen.getByLabelText('양'));
    await u.type(screen.getByLabelText('양'), '200');
    await u.click(screen.getByRole('button', { name: '이 음식 추가' }));
    expect(await screen.findByText('330kcal · 탄 0 · 단 62 · 지 7.2g')).toBeTruthy();

    // 직접 입력: 열량을 비우면 탄단지(4·4·9)로 계산, 내 음식으로 저장
    await u.click(screen.getByRole('button', { name: '저녁에 음식 추가' }));
    const form = within(document.querySelector<HTMLElement>('.entry-form')!);
    await u.type(form.getByLabelText('이름'), '김치찌개');
    await u.type(form.getByLabelText('양'), '1');
    await u.clear(form.getByLabelText('단위'));
    await u.type(form.getByLabelText('단위'), '그릇');
    await u.type(form.getByLabelText(/^탄수화물/), '20');
    await u.type(form.getByLabelText(/^단백질/), '25');
    await u.type(form.getByLabelText(/^지방/), '28');
    await u.click(form.getByLabelText(/내 음식으로 저장/));
    await u.click(screen.getByRole('button', { name: '이 음식 추가' }));
    expect((await screen.findAllByText('432kcal · 탄 20 · 단 25 · 지 28g')).length).toBe(2);
    expect(screen.getByRole('button', { name: '내 음식 김치찌개 삭제' })).toBeTruthy();
    const [kcalBar] = screen.getAllByRole('progressbar', { name: '열량' });
    expect(kcalBar!.getAttribute('aria-valuetext')).toMatch(/^762 \//);

    // 수정·삭제
    await u.click(screen.getByRole('button', { name: '닭가슴살(익힌 것) 양 늘리기' }));
    expect(await screen.findByText('347kcal · 탄 0 · 단 65.1 · 지 7.6g')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: '닭가슴살(익힌 것) 삭제' }));
    expect(screen.queryByText(/닭가슴살\(익힌 것\)/)).toBeNull();

    // 목표: 인바디 추천값에서 바꾸고, 되돌리기
    await u.click(screen.getByRole('button', { name: '목표 바꾸기' }));
    const targetCard = within(screen.getByRole('button', { name: '목표 저장' }).closest('section')!);
    await u.clear(targetCard.getByLabelText(/^열량/));
    await u.type(targetCard.getByLabelText(/^열량/), '2000');
    await u.click(screen.getByRole('button', { name: '탄수화물로 열량 맞추기' }));
    await u.click(screen.getByRole('button', { name: '목표 저장' }));
    expect(await screen.findByText('직접 정한 목표')).toBeTruthy();
    expect(screen.getAllByRole('progressbar', { name: '열량' })[0]!.getAttribute('aria-valuetext')).toMatch(/^432 \/ 2,000kcal/);

    // 끼니 이름 바꾸기
    await u.click(screen.getByRole('button', { name: '간식 이름 바꾸기' }));
    await u.clear(screen.getByLabelText('끼니 이름'));
    await u.type(screen.getByLabelText('끼니 이름'), '야식');
    await u.click(screen.getByRole('button', { name: '확인' }));
    expect(await screen.findByRole('heading', { name: '야식' })).toBeTruthy();

    // 다른 날: 전날에 식단 예시를 불러오고, 오늘로 돌아와 지난 식단을 불러온다
    await u.click(screen.getByRole('button', { name: '전날' }));
    expect(await screen.findByText(/음식 0개/)).toBeTruthy();
    await u.click(screen.getByRole('button', { name: /식단 예시 1 불러오기/ }));
    expect(await screen.findByText(/식단 예시 1을\(를\) 불러왔습니다/)).toBeTruthy();
    await u.click(screen.getByRole('button', { name: '다음 날' }));
    await u.click(await screen.findByRole('button', { name: /지난 식단 불러오기/ }));
    expect(await screen.findByText(/식단을\(를\) 불러왔습니다/)).toBeTruthy();
    expect(screen.queryByText('김치찌개 삭제')).toBeNull();

    // 템플릿으로 저장
    await u.type(screen.getByLabelText('내 식단 이름'), '평일');
    await u.click(screen.getByRole('button', { name: '내 식단으로 저장' }));
    expect(await screen.findByRole('button', { name: '평일 템플릿 삭제' })).toBeTruthy();

    // 홈 카드에 오늘 기록 진행률
    await goTo('home');
    const card = (await screen.findByText('하루 섭취 가이드')).closest('section')!;
    expect(within(card).getByText('직접 정한 목표')).toBeTruthy();
    expect(within(card).getAllByRole('progressbar').length).toBe(4);
    expect(within(card).queryByText('식단 예시 보기')).toBeNull();

    // 홈 → 식단 입력: 오늘 날짜의 식단 기록 화면
    const input = within(card).getByRole('link', { name: '식단 입력' });
    expect(input.getAttribute('href')).toBe('#/diet');
    await u.click(input);
    await goTo('diet');
    expect(await screen.findByRole('heading', { level: 1, name: '식단 기록' })).toBeTruthy();
    expect(screen.getByText(/^오늘 · 음식/)).toBeTruthy();

    // 식단 화면 → 식단 가이드, 가이드 → 식단 입력
    const toGuide = screen.getByRole('link', { name: /식단 가이드 보기/ });
    expect(toGuide.getAttribute('href')).toBe('#/guide?tab=diet');
    await goTo('guide?tab=diet');
    expect(await screen.findByText('하루 식단 예시')).toBeTruthy();
    expect(screen.getByRole('link', { name: '식단 입력' }).getAttribute('href')).toBe('#/diet');

    // 홈 상단 → 가이드(식단·운동 원칙·운동 방법, 첫 탭은 식단)
    await goTo('home');
    const top = await screen.findByRole('link', { name: /^가이드\s*식단\s*하루/ });
    expect(top.compareDocumentPosition(screen.getByText('하루 섭취 가이드')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(top.getAttribute('href')).toBe('#/guide');
    await u.click(top);
    await goTo('guide');
    expect(await screen.findByText('하루 목표')).toBeTruthy();
  });
});

describe('운동 현황', () => {
  it('홈 → 현황: 이번 주 목표·연속 기록, 주별/월별 전환, 날짜를 누르면 그날 기록, 지난 기간 이동', async () => {
    const u = user();
    act(() => actions.signInDemo());
    await goTo('home');
    render(<App />);
    await screen.findByText('샘플 사용자님의 오늘');
    // 홈 '이번 주' 카드: 요일 점과 현황 연결
    expect(screen.getByRole('list', { name: '이번 주 운동한 날' })).toBeTruthy();
    const link = screen.getByRole('link', { name: '운동 현황 ›' });
    expect(link.getAttribute('href')).toBe('#/stats');
    await u.click(link);
    await goTo('stats');

    expect(await screen.findByRole('heading', { level: 1, name: '운동 현황' }, { timeout: 5000 })).toBeTruthy();
    expect(document.title).toBe('운동 현황 · Minimal PT');
    expect(screen.getByRole('img', { name: /이번 주 목표 4회 중 \d회/ })).toBeTruthy();
    expect(screen.getByText('소모 칼로리(예상)')).toBeTruthy();
    expect(screen.getByText('총 볼륨(무게×횟수)')).toBeTruthy();
    expect(screen.getByText('요일별 기록')).toBeTruthy();
    expect(screen.getByText('부위별 세트')).toBeTruthy();

    // 월별 → 달력. 지난달로 옮기면 '이번 달로' 버튼이 생기고, 운동한 날을 누르면 그날 종목이 보인다
    await u.click(screen.getByRole('button', { name: '월별' }));
    expect(await screen.findByText('달력')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: '지난달' }));
    expect(screen.getByRole('button', { name: '이번 달로' })).toBeTruthy();
    const doneDay = within(screen.getByRole('grid'))
      .getAllByRole('button')
      .find((b) => /근력 \d회/.test(b.getAttribute('aria-label') ?? ''))!;
    expect(doneDay).toBeTruthy();
    await u.click(doneDay);
    expect(doneDay.getAttribute('aria-pressed')).toBe('true');
    const detail = document.querySelector<HTMLElement>('.day-detail')!;
    expect(within(detail).getAllByRole('listitem').length).toBeGreaterThan(0);
    expect(within(detail).getByText(/세트 · .*kcal/)).toBeTruthy();

    await u.click(screen.getByRole('button', { name: '이번 달로' }));
    expect(screen.queryByRole('button', { name: '이번 달로' })).toBeNull();
    await u.click(screen.getByRole('button', { name: '주별' }));
    expect(await screen.findByText('요일별 기록')).toBeTruthy();
  });

  it('현황에서 유산소 직접 기록 → 오늘 칸·유산소 카드·칼로리에 합쳐짐, 주소의 view= 로 보기 전환', async () => {
    const u = user();
    act(() => actions.signInDemo());
    await goTo('stats');
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1, name: '운동 현황' }, { timeout: 5000 })).toBeTruthy();
    const before = getState().data.cardio?.length ?? 0;

    await u.click(screen.getByText('유산소 직접 기록하기'));
    const minutes = screen.getByLabelText('시간(분)');
    await u.clear(minutes);
    await u.type(minutes, '40');
    await u.selectOptions(screen.getByLabelText('종류'), 'jog');
    await u.click(screen.getByRole('button', { name: '유산소 기록하기' }));
    expect(getState().data.cardio).toHaveLength(before + 1);
    const saved = getState().data.cardio!.at(-1)!;
    expect(saved).toMatchObject({ sessionId: 'manual', met: 'jog', seconds: 2400, completed: true });
    expect(saved.kcal).toBeGreaterThan(0);
    expect(screen.getByRole('status').textContent).toMatch(/오늘 조깅.*40분을 기록했습니다/);

    // 오늘 막대에 유산소가 붙고, 고른 날 요약에 그 기록이 보인다
    const todayBar = screen.getAllByRole('button').find((b) => /유산소 40분|유산소 \d+분/.test(b.getAttribute('aria-label') ?? '') && b.getAttribute('aria-pressed') === 'true');
    expect(todayBar).toBeTruthy();
    expect(within(document.querySelector<HTMLElement>('.day-detail')!).getByText(/조깅/)).toBeTruthy();
    // 같은 내용으로 두 번 저장되지 않는다
    expect(screen.getByRole('button', { name: '✓ 기록함' }).hasAttribute('disabled')).toBe(true);
    // 고른 날 요약에서 바로 지울 수 있다
    await u.click(screen.getByRole('button', { name: /조깅.* 기록 지우기/ }));
    await waitFor(() => expect(getState().data.cardio).toHaveLength(before));

    // 같은 화면에서 주소만 바꿔도 월별로 바뀐다
    await act(async () => {
      location.hash = '#/stats?view=month';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(await screen.findByText('달력')).toBeTruthy();
  });
});

describe('가이드 › 유산소·HIIT', () => {
  it('초보 루틴 운동 시작 → 타이머가 구간을 넘김 → 일시 정지 → 끝내기 → 걸린 시간 기록 저장', async () => {
    const u = user();
    act(() => actions.signInDemo());
    localStorage.removeItem('minimalpt.cardioRun');
    await goTo('guide?tab=cardio');
    render(<App />);
    expect(await screen.findByText('바로 시작하는 30분 루틴')).toBeTruthy();
    // 샘플 사용자는 중급이라 중급 루틴이 먼저, 초보로 바꾸면 루틴 4개. 칼로리는 체중 76kg 기준
    expect(screen.getAllByRole('button', { name: '운동 시작하기' })).toHaveLength(3);
    await u.click(screen.getByRole('button', { name: '초보(과체중 포함)' }));
    expect(screen.getByText(/체중 76kg 기준/)).toBeTruthy();
    expect(screen.getAllByRole('button', { name: '운동 시작하기' })).toHaveLength(4);
    expect(screen.getByText('근력과 유산소, 무엇을 먼저?')).toBeTruthy();
    expect(screen.getByRole('link', { name: '동시 훈련 순서 메타분석(Eddens)' })).toBeTruthy();

    const card = screen.getByText('걷기 인터벌 30분').closest('section')!;
    const t0 = Date.now();
    const now = vi.spyOn(Date, 'now').mockReturnValue(t0);
    await u.click(within(card).getByRole('button', { name: '운동 시작하기' }));
    const timer = await screen.findByRole('timer');
    expect(within(timer).getByText('편하게 걷기')).toBeTruthy();
    expect(within(timer).getByText('5:00')).toBeTruthy();

    // 5분 10초 뒤: 빠르게 걷기 1/4, 남은 1:50
    now.mockReturnValue(t0 + 310_000);
    expect(await within(timer).findByText('빠르게 걷기 (1/4)', {}, { timeout: 2000 })).toBeTruthy();
    expect(within(timer).getByText('1:50')).toBeTruthy();

    // 일시 정지 동안의 시간은 빠진다
    await u.click(screen.getByRole('button', { name: '일시 정지' }));
    now.mockReturnValue(t0 + 910_000);
    await u.click(screen.getByRole('button', { name: '계속하기' }));
    now.mockReturnValue(t0 + 920_000);
    await u.click(screen.getByRole('button', { name: '끝내기' }));
    expect(await screen.findByText('세션 종료')).toBeTruthy();
    expect(screen.getByText('5:20')).toBeTruthy();
    await u.click(screen.getByRole('button', { name: '기록 저장' }));
    now.mockRestore();

    const recent = (await screen.findByText('최근 유산소 기록')).closest('section')!;
    expect(within(recent).getByText(/걷기 인터벌 30분/)).toBeTruthy();
    expect(within(recent).getByText(/중간 종료/)).toBeTruthy();
    expect(within(recent).getByText(/5:20 ·/)).toBeTruthy();
    expect(localStorage.getItem('minimalpt.cardioRun')).toBeNull();
  });
});
