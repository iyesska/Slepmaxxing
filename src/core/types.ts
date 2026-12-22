export type UUID = string;

export type SleepSource = 'manual' | 'imported';

export interface SleepSession {
  id: UUID;
  startAt: string; // ISO
  endAt: string;   // ISO
  timezoneOffsetMinutes: number;
  durationMinutes: number; // asleep estimate (end-start - interruptions) capped >=0
  timeInBedMinutes: number;
  interruptionsCount: number;
  interruptionMinutes: number;
  qualityRating?: number | null; // 1-5 subjective
  source: SleepSource;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SleepInterruption {
  id: UUID;
  sessionId: UUID;
  startAt?: string;
  endAt?: string;
  minutes: number;
  note?: string;
}

export interface JournalEntry {
  id: UUID;
  date: string; // YYYY-MM-DD local
  mood: number; // 1-5
  energy: number; // 1-5
  sleepQuality: number; // 1-5
  stress: number; // 1-5
  caffeineMg?: number | null;
  alcoholUnits?: number | null;
  exerciseMinutes?: number | null;
  screenBeforeBedMinutes?: number | null;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SleepGoal {
  id: UUID;
  targetSleepMinutes: number;
  targetBedtime: string; // HH:mm
  targetWakeTime: string; // HH:mm
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Alarm {
  id: UUID;
  label: string;
  timeHHMM: string; // HH:mm 24h
  days: number[]; // 0=Sun ... 6=Sat
  enabled: boolean;
  vibrate: boolean;
  soundName: string; // 'default' | custom key
  gradualVolume: boolean;
  snoozeMinutes: number;
  smartWindowMinutes?: number | null; // reserved; null in v1
  createdAt: string;
  updatedAt: string;
}

export interface AppPrefs {
  hasOnboarded: boolean;
  userName: string;
  sleepGoalMinutes: number;
  targetBedtime: string;
  targetWakeTime: string;
  reminderMorningEnabled: boolean;
  reminderEveningEnabled: boolean;
  reminderMorningTime: string;
  reminderEveningTime: string;
}

export interface SleepScoreBreakdown {
  total: number | null;
  duration: number | null;
  efficiency: number | null;
  regularity: number | null;
  continuity: number | null;
  debt: number | null;
  weightsUsed: { duration: number; efficiency: number; regularity: number; continuity: number; debt: number };
  insufficientData: boolean;
  sampleSize: number;
  explanation: string[];
}

export interface CoachInsight {
  id: string;
  type: 'positive' | 'warning' | 'tip' | 'info';
  title: string;
  body: string;
  evidence?: string;
}
