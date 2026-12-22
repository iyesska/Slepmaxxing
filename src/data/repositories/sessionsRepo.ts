import { getDb } from '../db/database';
import { uuid, nowIso } from '../../core/utils';
import type { SleepSession, SleepInterruption } from '../../core/types';

type SessionRow = {
  id: string; start_at: string; end_at: string; timezone_offset_minutes: number;
  duration_minutes: number; time_in_bed_minutes: number; interruptions_count: number;
  interruption_minutes: number; quality_rating: number | null; source: string; notes: string | null;
  created_at: string; updated_at: string;
};

const mapSession = (r: SessionRow): SleepSession => ({
  id: r.id,
  startAt: r.start_at,
  endAt: r.end_at,
  timezoneOffsetMinutes: r.timezone_offset_minutes,
  durationMinutes: r.duration_minutes,
  timeInBedMinutes: r.time_in_bed_minutes,
  interruptionsCount: r.interruptions_count,
  interruptionMinutes: r.interruption_minutes,
  qualityRating: r.quality_rating,
  source: (r.source as SleepSession['source']) || 'manual',
  notes: r.notes ?? undefined,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export async function listSessions(limit = 200): Promise<SleepSession[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<SessionRow>('SELECT * FROM sleep_sessions ORDER BY start_at DESC LIMIT ?', [limit]);
  return rows.map(mapSession);
}

export async function getSession(id: string): Promise<SleepSession | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<SessionRow>('SELECT * FROM sleep_sessions WHERE id = ?', [id]);
  return row ? mapSession(row) : null;
}

export async function upsertSession(input: Omit<SleepSession, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<SleepSession> {
  const db = await getDb();
  const existing = input.id ? await getSession(input.id) : null;
  const now = nowIso();
  const session: SleepSession = {
    id: input.id ?? uuid(),
    startAt: input.startAt,
    endAt: input.endAt,
    timezoneOffsetMinutes: input.timezoneOffsetMinutes,
    durationMinutes: input.durationMinutes,
    timeInBedMinutes: input.timeInBedMinutes,
    interruptionsCount: input.interruptionsCount ?? 0,
    interruptionMinutes: input.interruptionMinutes ?? 0,
    qualityRating: input.qualityRating ?? null,
    source: input.source ?? 'manual',
    notes: input.notes ?? '',
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await db.runAsync(
    `INSERT INTO sleep_sessions (id,start_at,end_at,timezone_offset_minutes,duration_minutes,time_in_bed_minutes,interruptions_count,interruption_minutes,quality_rating,source,notes,created_at,updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(id) DO UPDATE SET
      start_at=excluded.start_at,end_at=excluded.end_at,timezone_offset_minutes=excluded.timezone_offset_minutes,
      duration_minutes=excluded.duration_minutes,time_in_bed_minutes=excluded.time_in_bed_minutes,
      interruptions_count=excluded.interruptions_count,interruption_minutes=excluded.interruption_minutes,
      quality_rating=excluded.quality_rating,source=excluded.source,notes=excluded.notes,updated_at=excluded.updated_at`,
    [session.id, session.startAt, session.endAt, session.timezoneOffsetMinutes, session.durationMinutes, session.timeInBedMinutes, session.interruptionsCount, session.interruptionMinutes, session.qualityRating ?? null, session.source, session.notes ?? '', session.createdAt, session.updatedAt]
  );
  return session;
}

export async function deleteSession(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM sleep_sessions WHERE id = ?', [id]);
}

export async function listInterruptions(sessionId: string): Promise<SleepInterruption[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: string; session_id: string; start_at: string | null; end_at: string | null; minutes: number; note: string | null }>(
    'SELECT * FROM sleep_interruptions WHERE session_id = ? ORDER BY start_at ASC', [sessionId]
  );
  return rows.map((r) => ({ id: r.id, sessionId: r.session_id, startAt: r.start_at ?? undefined, endAt: r.end_at ?? undefined, minutes: r.minutes, note: r.note ?? undefined }));
}

export async function replaceInterruptions(sessionId: string, items: Omit<SleepInterruption, 'id' | 'sessionId'>[]): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM sleep_interruptions WHERE session_id = ?', [sessionId]);
  for (const it of items) {
    await db.runAsync(
      'INSERT INTO sleep_interruptions (id, session_id, start_at, end_at, minutes, note) VALUES (?,?,?,?,?,?)',
      [uuid(), sessionId, it.startAt ?? null, it.endAt ?? null, it.minutes, it.note ?? null]
    );
  }
}
