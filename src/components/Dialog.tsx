// 확인 대화상자. 브라우저 기본 확인창(confirm) 대신 앱 안에서 띄운다.
// - 뒤로가기를 누르면 화면이 넘어가지 않고 대화상자만 닫힌다(취소로 처리).
// - Esc·바깥 누르기 = 취소, 열리면 '취소'에 초점, 닫히면 원래 누른 버튼으로 초점이 돌아간다.
import { useEffect, useRef, useState } from 'react';

export interface AskOptions {
  title?: string;
  /** 확인 버튼 글자. 기본 '확인' */
  confirm?: string;
  cancel?: string;
  /** 되돌릴 수 없는 일(삭제 등) */
  danger?: boolean;
}

interface Request extends AskOptions {
  message: string;
  resolve: (ok: boolean) => void;
}

let open: ((r: Request) => void) | null = null;
let auto = false;

/** 테스트용: 대화상자를 띄우지 않고 항상 확인으로 처리 */
export function setAutoConfirm(v: boolean) {
  auto = v;
}

/** 사용자에게 확인을 받는다. true = 확인 */
export function ask(message: string, options: AskOptions = {}): Promise<boolean> {
  if (auto) return Promise.resolve(true);
  if (!open) return Promise.resolve(window.confirm(message));
  return new Promise((resolve) => open!({ ...options, message, resolve }));
}

export function DialogHost() {
  const [req, setReq] = useState<Request | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  /** 뒤로가기로 닫을 수 있게 넣어 둔 기록이 아직 남아 있는지 */
  const pushed = useRef(false);

  useEffect(() => {
    open = (r) => {
      opener.current = document.activeElement as HTMLElement | null;
      setReq((cur) => {
        cur?.resolve(false);
        return r;
      });
    };
    return () => {
      open = null;
    };
  }, []);

  const close = (ok: boolean) => {
    if (!req) return;
    req.resolve(ok);
    setReq(null);
    // 넣어 둔 기록을 되돌린다(뒤로가기로 닫힌 경우에는 이미 빠져 있다)
    if (pushed.current) {
      pushed.current = false;
      history.back();
    }
    opener.current?.focus?.();
  };

  useEffect(() => {
    if (!req) return;
    history.pushState({ dialog: true }, '');
    pushed.current = true;
    cancelRef.current?.focus();
    const onPop = () => {
      if (!pushed.current) return;
      pushed.current = false;
      req.resolve(false);
      setReq(null);
      opener.current?.focus?.();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(false);
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
    // close 는 req 에만 달려 있다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [req]);

  if (!req) return null;
  return (
    <div className="dlg-back" onMouseDown={(e) => e.target === e.currentTarget && close(false)}>
      <div className="dlg" role="alertdialog" aria-modal="true" aria-labelledby={req.title ? 'dlg-title' : undefined} aria-describedby="dlg-msg">
        {req.title && (
          <h2 id="dlg-title" className="dlg-title">
            {req.title}
          </h2>
        )}
        <p id="dlg-msg" className="dlg-msg">
          {req.message}
        </p>
        <div className="dlg-actions">
          <button
            ref={cancelRef}
            type="button"
            className="btn"
            onClick={() => close(false)}
            onKeyDown={(e) => {
              // 두 버튼 사이에서만 Tab 이 돈다
              if (e.key === 'Tab') {
                e.preventDefault();
                (e.currentTarget.nextElementSibling as HTMLElement | null)?.focus();
              }
            }}
          >
            {req.cancel ?? '취소'}
          </button>
          <button
            type="button"
            className={`btn primary${req.danger ? ' is-danger' : ''}`}
            onClick={() => close(true)}
            onKeyDown={(e) => {
              if (e.key === 'Tab') {
                e.preventDefault();
                cancelRef.current?.focus();
              }
            }}
          >
            {req.confirm ?? '확인'}
          </button>
        </div>
      </div>
    </div>
  );
}
