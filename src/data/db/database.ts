import * as SQLite from 'expo-sqlite';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('slepmaxxing.db');
  }
  return dbPromise;
}

export async function initDb(): Promise<void> {
  const db = await getDb();
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS schema_meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sleep_sessions (
      id TEXT PRIMARY KEY NOT NULL,
      start_at TEXT NOT NULL,
      end_at TEXT NOT NULL,
      timezone_offset_minutes INTEGER NOT NULL,
      duration_minutes INTEGER NOT NULL,
      time_in_bed_minutes INTEGER NOT NULL,
      interruptions_count INTEGER NOT NULL DEFAULT 0,
      interruption_minutes INTEGER NOT NULL DEFAULT 0,
      quality_rating INTEGER,
      source TEXT NOT NULL DEFAULT 'manual',
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_start ON sleep_sessions(start_at DESC);

    CREATE TABLE IF NOT EXISTS sleep_interruptions (
      id TEXT PRIMARY KEY NOT NULL,
      session_id TEXT NOT NULL,
      start_at TEXT,
      end_at TEXT,
      minutes INTEGER NOT NULL DEFAULT 0,
      note TEXT,
      FOREIGN KEY (session_id) REFERENCES sleep_sessions(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_interruptions_session ON sleep_interruptions(session_id);

    CREATE TABLE IF NOT EXISTS journal_entries (
      id TEXT PRIMARY KEY NOT NULL,
      date TEXT NOT NULL UNIQUE,
      mood INTEGER NOT NULL,
      energy INTEGER NOT NULL,
      sleep_quality INTEGER NOT NULL,
      stress INTEGER NOT NULL,
      caffeine_mg INTEGER,
      alcohol_units REAL,
      exercise_minutes INTEGER,
      screen_before_bed_minutes INTEGER,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_journal_date ON journal_entries(date DESC);

    CREATE TABLE IF NOT EXISTS sleep_goals (
      id TEXT PRIMARY KEY NOT NULL,
      target_sleep_minutes INTEGER NOT NULL,
      target_bedtime TEXT NOT NULL,
      target_wake_time TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS alarms (
      id TEXT PRIMARY KEY NOT NULL,
      label TEXT NOT NULL,
      time_hhmm TEXT NOT NULL,
      days_csv TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      vibrate INTEGER NOT NULL DEFAULT 1,
      sound_name TEXT NOT NULL DEFAULT 'default',
      gradual_volume INTEGER NOT NULL DEFAULT 0,
      snooze_minutes INTEGER NOT NULL DEFAULT 9,
      smart_window_minutes INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_prefs (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);

  // lightweight migration marker
  await db.runAsync(
    `INSERT INTO schema_meta(key, value) VALUES('schema_version', '1')
     ON CONFLICT(key) DO UPDATE SET value=excluded.value WHERE schema_meta.value < '1'`
  );
}

export async function clearAllData(): Promise<void> {
  const db = await getDb();
  await db.execAsync(`
    DELETE FROM sleep_interruptions;
    DELETE FROM sleep_sessions;
    DELETE FROM journal_entries;
    DELETE FROM sleep_goals;
    DELETE FROM alarms;
    DELETE FROM app_prefs;
  `);
}

export async function resetDatabaseForDev(): Promise<void> {
  const db = await getDb();
  await db.execAsync(`
    DROP TABLE IF EXISTS sleep_interruptions;
    DROP TABLE IF EXISTS sleep_sessions;
    DROP TABLE IF EXISTS journal_entries;
    DROP TABLE IF EXISTS sleep_goals;
    DROP TABLE IF EXISTS alarms;
    DROP TABLE IF EXISTS app_prefs;
    DROP TABLE IF EXISTS schema_meta;
  `);
  dbPromise = null;
  await initDb();
}
