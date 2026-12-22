import { getDb } from '../db/database';
import { uuid, nowIso } from '../../core/utils';
import type { Alarm } from '../../core/types';

type Row = {
  id: string; label: string; time_hhmm: string; days_csv: string; enabled: number; vibrate: number;
  sound_name: string; gradual_volume: number; snooze_minutes: number; smart_window_minutes: number | null;
  created_at: string; updated_at: string;
};
const map = (r: Row): Alarm => ({
  id: r.id, label: r.label, timeHHMM: r.time_hhmm,
  days: r.days_csv ? r.days_csv.split(',').filter(Boolean).map(Number) : [],
  enabled: !!r.enabled, vibrate: !!r.vibrate, soundName: r.sound_name,
  gradualVolume: !!r.gradual_volume, snoozeMinutes: r.snooze_minutes,
  smartWindowMinutes: r.smart_window_minutes, createdAt: r.created_at, updatedAt: r.updated_at,
});

export async function listAlarms(): Promise<Alarm[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Row>('SELECT * FROM alarms ORDER BY time_hhmm ASC');
  return rows.map(map);
}

export async function upsertAlarm(input: Omit<Alarm, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<Alarm> {
  const db = await getDb();
  const now = nowIso();
  const alarm: Alarm = {
    id: input.id ?? uuid(),
    label: input.label,
    timeHHMM: input.timeHHMM,
    days: input.days,
    enabled: input.enabled,
    vibrate: input.vibrate,
    soundName: input.soundName ?? 'default',
    gradualVolume: input.gradualVolume ?? false,
    snoozeMinutes: input.snoozeMinutes ?? 9,
    smartWindowMinutes: input.smartWindowMinutes ?? null,
    createdAt: now,
    updatedAt: now,
  };
  // preserve createdAt on update
  if (input.id) {
    const existing = await db.getFirstAsync<Row>('SELECT * FROM alarms WHERE id = ?', [input.id]);
    if (existing) alarm.createdAt = existing.created_at;
  }
  await db.runAsync(
    `INSERT INTO alarms (id,label,time_hhmm,days_csv,enabled,vibrate,sound_name,gradual_volume,snooze_minutes,smart_window_minutes,created_at,updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(id) DO UPDATE SET label=excluded.label,time_hhmm=excluded.time_hhmm,days_csv=excluded.days_csv,enabled=excluded.enabled,vibrate=excluded.vibrate,
     sound_name=excluded.sound_name,gradual_volume=excluded.gradual_volume,snooze_minutes=excluded.snooze_minutes,smart_window_minutes=excluded.smart_window_minutes,updated_at=excluded.updated_at`,
    [alarm.id, alarm.label, alarm.timeHHMM, alarm.days.join(','), alarm.enabled ? 1 : 0, alarm.vibrate ? 1 : 0, alarm.soundName, alarm.gradualVolume ? 1 : 0, alarm.snoozeMinutes, alarm.smartWindowMinutes ?? null, alarm.createdAt, alarm.updatedAt]
  );
  return alarm;
}

export async function deleteAlarm(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM alarms WHERE id = ?', [id]);
}

export async function setAlarmEnabled(id: string, enabled: boolean): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE alarms SET enabled = ?, updated_at = ? WHERE id = ?', [enabled ? 1 : 0, nowIso(), id]);
}
