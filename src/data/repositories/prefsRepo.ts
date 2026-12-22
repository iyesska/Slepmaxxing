import { getDb } from '../db/database';
import { DEFAULT_PREFS } from '../../core/constants';
import type { AppPrefs } from '../../core/types';

export async function getPrefs(): Promise<AppPrefs> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM app_prefs');
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const get = (k: keyof AppPrefs, fallback: any) => {
    if (!map.has(k)) return fallback;
    const v = map.get(k)!;
    if (typeof fallback === 'boolean') return v === '1' || v === 'true';
    if (typeof fallback === 'number') return Number(v);
    return v;
  };
  return {
    hasOnboarded: get('hasOnboarded', DEFAULT_PREFS.hasOnboarded),
    userName: get('userName', DEFAULT_PREFS.userName),
    sleepGoalMinutes: get('sleepGoalMinutes', DEFAULT_PREFS.sleepGoalMinutes),
    targetBedtime: get('targetBedtime', DEFAULT_PREFS.targetBedtime),
    targetWakeTime: get('targetWakeTime', DEFAULT_PREFS.targetWakeTime),
    reminderMorningEnabled: get('reminderMorningEnabled', DEFAULT_PREFS.reminderMorningEnabled),
    reminderEveningEnabled: get('reminderEveningEnabled', DEFAULT_PREFS.reminderEveningEnabled),
    reminderMorningTime: get('reminderMorningTime', DEFAULT_PREFS.reminderMorningTime),
    reminderEveningTime: get('reminderEveningTime', DEFAULT_PREFS.reminderEveningTime),
  };
}

export async function setPref<K extends keyof AppPrefs>(key: K, value: AppPrefs[K]): Promise<void> {
  const db = await getDb();
  const stored = typeof value === 'boolean' ? (value ? '1' : '0') : String(value);
  await db.runAsync(
    `INSERT INTO app_prefs(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value`,
    [key, stored]
  );
}

export async function setPrefs(patch: Partial<AppPrefs>): Promise<void> {
  for (const [k, v] of Object.entries(patch)) {
    await setPref(k as keyof AppPrefs, v as any);
  }
}
