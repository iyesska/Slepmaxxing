import { getDb } from '../db/database';
import { uuid, nowIso } from '../../core/utils';
import type { SleepGoal } from '../../core/types';

type Row = { id: string; target_sleep_minutes: number; target_bedtime: string; target_wake_time: string; is_active: number; created_at: string; updated_at: string };
const map = (r: Row): SleepGoal => ({ id: r.id, targetSleepMinutes: r.target_sleep_minutes, targetBedtime: r.target_bedtime, targetWakeTime: r.target_wake_time, isActive: !!r.is_active, createdAt: r.created_at, updatedAt: r.updated_at });

export async function getActiveGoal(): Promise<SleepGoal | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Row>('SELECT * FROM sleep_goals WHERE is_active = 1 ORDER BY updated_at DESC LIMIT 1');
  return row ? map(row) : null;
}

export async function saveGoal(input: { targetSleepMinutes: number; targetBedtime: string; targetWakeTime: string }): Promise<SleepGoal> {
  const db = await getDb();
  const now = nowIso();
  const existing = await getActiveGoal();
  const goal: SleepGoal = {
    id: existing?.id ?? uuid(),
    targetSleepMinutes: input.targetSleepMinutes,
    targetBedtime: input.targetBedtime,
    targetWakeTime: input.targetWakeTime,
    isActive: true,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  // deactivate others
  await db.runAsync('UPDATE sleep_goals SET is_active = 0');
  await db.runAsync(
    `INSERT INTO sleep_goals (id,target_sleep_minutes,target_bedtime,target_wake_time,is_active,created_at,updated_at)
     VALUES (?,?,?,?,1,?,?)
     ON CONFLICT(id) DO UPDATE SET target_sleep_minutes=excluded.target_sleep_minutes,target_bedtime=excluded.target_bedtime,target_wake_time=excluded.target_wake_time,is_active=1,updated_at=excluded.updated_at`,
    [goal.id, goal.targetSleepMinutes, goal.targetBedtime, goal.targetWakeTime, goal.createdAt, goal.updatedAt]
  );
  return goal;
}
