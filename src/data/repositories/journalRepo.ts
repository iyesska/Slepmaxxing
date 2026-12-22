import { getDb } from '../db/database';
import { uuid, nowIso } from '../../core/utils';
import type { JournalEntry } from '../../core/types';

type Row = {
  id: string; date: string; mood: number; energy: number; sleep_quality: number; stress: number;
  caffeine_mg: number | null; alcohol_units: number | null; exercise_minutes: number | null; screen_before_bed_minutes: number | null;
  notes: string | null; created_at: string; updated_at: string;
};

const map = (r: Row): JournalEntry => ({
  id: r.id, date: r.date, mood: r.mood, energy: r.energy, sleepQuality: r.sleep_quality, stress: r.stress,
  caffeineMg: r.caffeine_mg, alcoholUnits: r.alcohol_units, exerciseMinutes: r.exercise_minutes,
  screenBeforeBedMinutes: r.screen_before_bed_minutes, notes: r.notes ?? undefined, createdAt: r.created_at, updatedAt: r.updated_at,
});

export async function listJournalEntries(limit = 120): Promise<JournalEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Row>('SELECT * FROM journal_entries ORDER BY date DESC LIMIT ?', [limit]);
  return rows.map(map);
}

export async function getJournalByDate(date: string): Promise<JournalEntry | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Row>('SELECT * FROM journal_entries WHERE date = ?', [date]);
  return row ? map(row) : null;
}

export async function upsertJournalEntry(input: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<JournalEntry> {
  const db = await getDb();
  const existing = await getJournalByDate(input.date);
  const now = nowIso();
  const entry: JournalEntry = {
    id: input.id ?? existing?.id ?? uuid(),
    date: input.date,
    mood: input.mood,
    energy: input.energy,
    sleepQuality: input.sleepQuality,
    stress: input.stress,
    caffeineMg: input.caffeineMg ?? null,
    alcoholUnits: input.alcoholUnits ?? null,
    exerciseMinutes: input.exerciseMinutes ?? null,
    screenBeforeBedMinutes: input.screenBeforeBedMinutes ?? null,
    notes: input.notes ?? '',
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await db.runAsync(
    `INSERT INTO journal_entries (id,date,mood,energy,sleep_quality,stress,caffeine_mg,alcohol_units,exercise_minutes,screen_before_bed_minutes,notes,created_at,updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(date) DO UPDATE SET
      mood=excluded.mood,energy=excluded.energy,sleep_quality=excluded.sleep_quality,stress=excluded.stress,
      caffeine_mg=excluded.caffeine_mg,alcohol_units=excluded.alcohol_units,exercise_minutes=excluded.exercise_minutes,
      screen_before_bed_minutes=excluded.screen_before_bed_minutes,notes=excluded.notes,updated_at=excluded.updated_at`,
    [entry.id, entry.date, entry.mood, entry.energy, entry.sleepQuality, entry.stress, entry.caffeineMg ?? null, entry.alcoholUnits ?? null, entry.exerciseMinutes ?? null, entry.screenBeforeBedMinutes ?? null, entry.notes ?? '', entry.createdAt, entry.updatedAt]
  );
  return entry;
}

export async function deleteJournalEntry(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM journal_entries WHERE id = ?', [id]);
}
