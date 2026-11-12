// 운동 알림: 고른 요일·시각에 매주 반복되는 기기 알림을 건다(앱 전용).
// 서버 없이 기기가 직접 울리므로 웹에서는 쓰지 않는다. 설정은 기기마다 다르니 백업 데이터가 아닌 별도 키에 둔다.
import { isNativeApp } from './platform';

/** 0=일 … 6=토 (JS Date 기준) */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export const WEEKDAY_LABEL = ['일', '월', '화', '수', '목', '금', '토'] as const;

export interface ReminderSettings {
  enabled: boolean;
  days: Weekday[];
  /** "HH:MM" */
  time: string;
}

const KEY = 'minimalpt.reminders';

/** 주당 운동 일수에 맞춘 기본 요일. 하루씩 쉬도록 띄운다. */
export function defaultDays(daysPerWeek: number): Weekday[] {
  const table: Record<number, Weekday[]> = {
    1: [3],
    2: [1, 4],
    3: [1, 3, 5],
    4: [1, 2, 4, 5],
    5: [1, 2, 3, 4, 5],
    6: [1, 2, 3, 4, 5, 6],
    7: [0, 1, 2, 3, 4, 5, 6],
  };
  return table[Math.min(7, Math.max(1, Math.round(daysPerWeek)))]!;
}

export const defaultSettings = (daysPerWeek: number): ReminderSettings => ({ enabled: false, days: defaultDays(daysPerWeek), time: '19:00' });

export function loadSettings(daysPerWeek: number): ReminderSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...defaultSettings(daysPerWeek), ...(JSON.parse(raw) as Partial<ReminderSettings>) };
  } catch {
    // 저장소를 못 읽으면 기본값
  }
  return defaultSettings(daysPerWeek);
}

export function saveSettings(s: ReminderSettings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // 저장 실패해도 알림 자체는 이미 걸려 있다
  }
}

export function parseTime(time: string): { hour: number; minute: number } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  return hour < 24 && minute < 60 ? { hour, minute } : null;
}

export interface PlannedReminder {
  /** 요일마다 고정 id. 다시 걸 때 같은 id 를 지우고 새로 건다. */
  id: number;
  /** Capacitor 기준 1=일 … 7=토 */
  weekday: number;
  hour: number;
  minute: number;
  title: string;
  body: string;
}

const ID_BASE = 7100;
export const ALL_REMINDER_IDS = [0, 1, 2, 3, 4, 5, 6].map((d) => ID_BASE + d);

/** 설정을 기기 알림 목록으로 바꾼다. 꺼져 있거나 시각이 잘못되면 빈 목록. */
export function planReminders(s: ReminderSettings, routineName?: string): PlannedReminder[] {
  const t = parseTime(s.time);
  if (!s.enabled || !t) return [];
  const days = [...new Set(s.days)].sort();
  return days.map((d) => ({
    id: ID_BASE + d,
    weekday: d + 1,
    ...t,
    title: '오늘은 운동하는 날',
    body: routineName ? `${routineName} 다음 차례를 시작해 보세요.` : '오늘 운동을 기록해 보세요.',
  }));
}

/** "월·수·금 19:00" */
export function reminderText(s: ReminderSettings): string {
  if (!s.enabled || s.days.length === 0) return '꺼짐';
  const days = [...new Set(s.days)].sort().map((d) => WEEKDAY_LABEL[d]).join('·');
  return `${days} ${s.time}`;
}

export type ApplyResult = 'scheduled' | 'cleared' | 'denied' | 'unsupported';

/** 기존 알림을 지우고 설정대로 다시 건다. */
export async function applyReminders(s: ReminderSettings, routineName?: string): Promise<ApplyResult> {
  if (!isNativeApp) return 'unsupported';
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  await LocalNotifications.cancel({ notifications: ALL_REMINDER_IDS.map((id) => ({ id })) });
  const plan = planReminders(s, routineName);
  if (plan.length === 0) return 'cleared';

  let perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted') perm = await LocalNotifications.requestPermissions();
  if (perm.display !== 'granted') return 'denied';

  await LocalNotifications.schedule({
    notifications: plan.map((r) => ({
      id: r.id,
      title: r.title,
      body: r.body,
      // 운동 알림은 몇 분 늦어도 괜찮다. 정확한 알람을 요구하면 안드로이드 12+에서
      // '알람 및 리마인더' 설정 화면으로 튕기므로 일반 알람으로 건다.
      isExactNotification: false,
      schedule: { on: { weekday: r.weekday, hour: r.hour, minute: r.minute }, allowWhileIdle: true },
    })),
  });
  return 'scheduled';
}

/** 알림을 눌러 앱이 열리면 기록 화면으로 보낸다. */
export async function listenReminderTap(onTap: () => void) {
  if (!isNativeApp) return;
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  await LocalNotifications.addListener('localNotificationActionPerformed', (e) => {
    if (ALL_REMINDER_IDS.includes(e.notification.id)) onTap();
  });
}
