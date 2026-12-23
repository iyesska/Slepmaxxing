import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Alarm } from '../../core/types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const CHANNEL_ID = 'slepmaxxing-alarms';
const REMINDER_CHANNEL_ID = 'slepmaxxing-reminders';

export async function ensureNotificationSetup(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  let final = existing;
  if (existing !== 'granted') {
    const req = await Notifications.requestPermissionsAsync();
    final = req.status;
  }
  if (final !== 'granted') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Alarmas de Slepmaxxing',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#7CE7D8',
      sound: 'default',
      enableVibrate: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
    await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: 'Recordatorios',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: 'default',
    });
  }
  return true;
}

export async function cancelAlarmNotifications(alarmId: string): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of scheduled) {
    const data = n.content.data as any;
    if (data?.alarmId === alarmId) {
      await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
  }
}

export async function scheduleAlarm(alarm: Alarm): Promise<void> {
  await cancelAlarmNotifications(alarm.id);
  if (!alarm.enabled) return;

  const [h, m] = alarm.timeHHMM.split(':').map(Number);
  const days = alarm.days.length ? alarm.days : [0,1,2,3,4,5,6];
  for (const weekday of days) {
    // Expo weekday: 1=Sunday ... 7=Saturday
    const expoWeekday = weekday === 0 ? 1 : weekday + 1;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: alarm.label || 'Hora de despertar',
        body: 'Slepmaxxing: tu alarma está sonando.',
        sound: 'default',
        data: { alarmId: alarm.id, type: 'alarm' },
        ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: expoWeekday,
        hour: h,
        minute: m,
      },
    });
  }
}

export async function rescheduleAllAlarms(alarms: Alarm[]): Promise<void> {
  const ok = await ensureNotificationSetup();
  if (!ok) return;
  // clear previous alarm notifications
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of scheduled) {
    const data = n.content.data as any;
    if (data?.type === 'alarm') await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
  for (const alarm of alarms) {
    if (alarm.enabled) await scheduleAlarm(alarm);
  }
}

export async function sendTestNotification(): Promise<void> {
  const ok = await ensureNotificationSetup();
  if (!ok) return;
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Slepmaxxing', body: 'Notificación de prueba. Tus alarmas están configuradas.', sound: 'default', ...(Platform.OS === 'android' ? { channelId: REMINDER_CHANNEL_ID } : {}) },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2 },
  });
}

const REMINDER_IDS = { morning: 'slepmaxxing-reminder-morning', evening: 'slepmaxxing-reminder-evening' } as const;

export async function cancelReminderByKind(kind: 'morning' | 'evening'): Promise<void> {
  await cancelReminder(kind);
}

async function cancelReminder(kind: keyof typeof REMINDER_IDS): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of scheduled) {
    const data = n.content.data as any;
    if (data?.reminderKind === kind) await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
}

export async function scheduleDailyReminder(kind: 'morning' | 'evening', timeHHMM: string, enabled: boolean): Promise<void> {
  await cancelReminder(kind);
  if (!enabled) return;
  const ok = await ensureNotificationSetup();
  if (!ok) return;
  const [hour, minute] = timeHHMM.split(':').map(Number);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return;
  const content = kind === 'morning'
    ? { title: 'Buenos días — Slepmaxxing', body: 'Registra cómo dormiste y cómo te sientes hoy (toma 20 segundos).', data: { type: 'reminder', reminderKind: kind } }
    : { title: 'Hora de desconectar — Slepmaxxing', body: 'Prepárate para dormir a tu hora objetivo. Tu yo de mañana lo agradece.', data: { type: 'reminder', reminderKind: kind } };
  await Notifications.scheduleNotificationAsync({
    content: { ...content, sound: 'default', ...(Platform.OS === 'android' ? { channelId: REMINDER_CHANNEL_ID } : {}) },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute },
  });
}

export async function syncReminders(prefs: { reminderMorningEnabled: boolean; reminderMorningTime: string; reminderEveningEnabled: boolean; reminderEveningTime: string }): Promise<void> {
  await scheduleDailyReminder('morning', prefs.reminderMorningTime, prefs.reminderMorningEnabled);
  await scheduleDailyReminder('evening', prefs.reminderEveningTime, prefs.reminderEveningEnabled);
}
