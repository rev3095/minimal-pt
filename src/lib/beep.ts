// 유산소 타이머의 짧은 소리 알림(Web Audio). 소리 파일 없이 사인파로 만든다.
// 브라우저는 사용자가 누른 뒤에만 소리를 허락하므로, 시작·계속 버튼에서 unlockAudio()를 부른다.
import type { Cue } from './cardio';

type Ctx = AudioContext;
let ctx: Ctx | null = null;

const SOUND_KEY = 'minimalpt.cardioSound';
export const soundOn = () => localStorage.getItem(SOUND_KEY) !== 'off';
export const setSoundOn = (on: boolean) => localStorage.setItem(SOUND_KEY, on ? 'on' : 'off');

export function unlockAudio() {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    void ctx.resume();
  } catch {
    ctx = null;
  }
}

/** [주파수 Hz, 길이 초] 차례로 */
const TONES: Record<Cue, [number, number][]> = {
  tick: [[880, 0.07]],
  work: [[1320, 0.22]],
  easy: [[660, 0.22]],
  done: [
    [880, 0.15],
    [1100, 0.15],
    [1320, 0.35],
  ],
};

export function playCue(cue: Cue) {
  if (!ctx || !soundOn()) return;
  try {
    let t = ctx.currentTime + 0.01;
    for (const [freq, dur] of TONES[cue]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      // 딸깍 소리가 나지 않게 짧게 올렸다 내린다
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.3, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
      t += dur + 0.06;
    }
  } catch {
    // 소리를 못 내도 타이머는 그대로
  }
}
