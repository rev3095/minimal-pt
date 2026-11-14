// @vitest-environment jsdom
// 확인 대화상자: 확인·취소·Esc·뒤로가기, 그리고 뒤로가기가 화면 이동이 아니라 대화상자 닫기로 끝나는지.
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { DialogHost, ask, setAutoConfirm } from './Dialog';

afterEach(() => {
  cleanup();
  setAutoConfirm(false);
});

async function open(message: string, options = {}) {
  // 약속을 그대로 돌려주면 await 가 답까지 기다리므로 상자에 담아 준다
  const box = { answer: Promise.resolve(false) };
  await act(async () => {
    box.answer = ask(message, options);
  });
  return box;
}

describe('확인 대화상자', () => {
  it('확인을 누르면 true, 취소를 누르면 false', async () => {
    render(<DialogHost />);
    const a = await open('기록을 삭제할까요?', { confirm: '삭제', danger: true });
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(screen.getByText('기록을 삭제할까요?')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: '삭제' }));
    expect(await a.answer).toBe(true);
    expect(screen.queryByRole('alertdialog')).toBeNull();

    const b = await open('바꿀까요?');
    await userEvent.click(screen.getByRole('button', { name: '취소' }));
    expect(await b.answer).toBe(false);
  });

  it('열리면 취소에 초점이 가고 Esc 로 닫힌다', async () => {
    render(<DialogHost />);
    const a = await open('지울까요?');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '취소' }));
    await userEvent.keyboard('{Escape}');
    expect(await a.answer).toBe(false);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('뒤로가기를 누르면 주소는 그대로이고 대화상자만 닫힌다', async () => {
    location.hash = '#/log';
    render(<DialogHost />);
    const a = await open('운동을 취소할까요?');
    expect(history.state).toEqual({ dialog: true });
    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(await a.answer).toBe(false);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(location.hash).toBe('#/log');
  });

  it('화면에 올려 두지 않았거나 자동 확인이면 대화상자 없이 답한다', async () => {
    setAutoConfirm(true);
    expect(await ask('아무거나')).toBe(true);
  });
});
