import { create } from 'zustand';
import { clearAllData } from '../data/db/database';
import type { SleepSession, JournalEntry, Alarm, SleepGoal, AppPrefs, SleepScoreBreakdown, CoachInsight } from '../core/types';
import { DEFAULT_PREFS } from '../core/constants';
import { getPrefs, setPrefs } from '../data/repositories/prefsRepo';
import { listSessions, upsertSession, deleteSession } from '../data/repositories/sessionsRepo';
import { listJournalEntries, upsertJournalEntry, deleteJournalEntry } from '../data/repositories/journalRepo';
import { listAlarms, upsertAlarm, deleteAlarm, setAlarmEnabled } from '../data/repositories/alarmsRepo';
import { getActiveGoal, saveGoal } from '../data/repositories/goalsRepo';
import { computeSleepScore } from '../domain/score/sleepScore';
import { computeSleepDebt } from '../domain/debt/sleepDebt';
import { computeCircadian } from '../domain/circadian/circadian';
import { generateCoachInsights } from '../domain/coach/coach';
import { computeStreaks, computeWeekSummary, type SleepStreaks, type WeekSummary } from '../domain/sleep/streaks';
import { syncReminders } from '../services/notifications/alarms';

interface AppState {
  ready: boolean;
  loading: boolean;
  prefs: AppPrefs;
  sessions: SleepSession[];
  journal: JournalEntry[];
  alarms: Alarm[];
  goal: SleepGoal | null;
  score: SleepScoreBreakdown;
  insights: CoachInsight[];
  hydrate: () => Promise<void>;
  refresh: () => Promise<void>;

  savePrefs: (patch: Partial<AppPrefs>) => Promise<void>;
  completeOnboarding: (name: string, goalMinutes: number, bedtime: string, waketime: string) => Promise<void>;

  addOrUpdateSession: (input: Omit<SleepSession, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<SleepSession>;
  removeSession: (id: string) => Promise<void>;

  addOrUpdateJournal: (input: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  removeJournal: (id: string) => Promise<void>;

  addOrUpdateAlarm: (input: Omit<Alarm, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<Alarm>;
  removeAlarm: (id: string) => Promise<void>;
  toggleAlarm: (id: string, enabled: boolean) => Promise<void>;

  setGoal: (input: { targetSleepMinutes: number; targetBedtime: string; targetWakeTime: string }) => Promise<void>;

  wipeAllData: () => Promise<void>;
}

function derive(sessions: SleepSession[], journal: JournalEntry[], goalMinutes: number) {
  const score = computeSleepScore(sessions, goalMinutes);
  const insights = generateCoachInsights({ sessions, journal, goalMinutes, score });
  return { score, insights };
}

export const useAppStore = create<AppState>((set, get) => ({
  ready: false,
  loading: false,
  prefs: { ...DEFAULT_PREFS },
  sessions: [],
  journal: [],
  alarms: [],
  goal: null,
  score: { total: null, duration: null, efficiency: null, regularity: null, continuity: null, debt: null, weightsUsed: { duration: 35, efficiency: 20, regularity: 20, continuity: 15, debt: 10 }, insufficientData: true, sampleSize: 0, explanation: [] },
  insights: [],

  hydrate: async () => {
    set({ loading: true });
    const [prefs, sessions, journal, alarms, goal] = await Promise.all([
      getPrefs(), listSessions(365), listJournalEntries(365), listAlarms(), getActiveGoal(),
    ]);
    const goalMinutes = goal?.targetSleepMinutes ?? prefs.sleepGoalMinutes;
    const derived = derive(sessions, journal, goalMinutes);
    set({ prefs, sessions, journal, alarms, goal, ...derived, ready: true, loading: false });
    void syncReminders(prefs);
  },

  refresh: async () => {
    const [sessions, journal, alarms, goal, prefs] = await Promise.all([
      listSessions(365), listJournalEntries(365), listAlarms(), getActiveGoal(), getPrefs(),
    ]);
    const goalMinutes = goal?.targetSleepMinutes ?? prefs.sleepGoalMinutes;
    const derived = derive(sessions, journal, goalMinutes);
    set({ sessions, journal, alarms, goal, prefs, ...derived });
  },

  savePrefs: async (patch) => {
    await setPrefs(patch);
    const prefs = { ...get().prefs, ...patch };
    set({ prefs });
    if ('reminderMorningEnabled' in patch || 'reminderMorningTime' in patch || 'reminderEveningEnabled' in patch || 'reminderEveningTime' in patch) {
      void syncReminders(prefs);
    }
  },

  completeOnboarding: async (name, goalMinutes, bedtime, waketime) => {
    await setPrefs({ hasOnboarded: true, userName: name, sleepGoalMinutes: goalMinutes, targetBedtime: bedtime, targetWakeTime: waketime });
    await saveGoal({ targetSleepMinutes: goalMinutes, targetBedtime: bedtime, targetWakeTime: waketime });
    await get().refresh();
  },

  addOrUpdateSession: async (input) => {
    const saved = await upsertSession(input);
    await get().refresh();
    return saved;
  },
  removeSession: async (id) => { await deleteSession(id); await get().refresh(); },

  addOrUpdateJournal: async (input) => { await upsertJournalEntry(input); await get().refresh(); },
  removeJournal: async (id) => { await deleteJournalEntry(id); await get().refresh(); },

  addOrUpdateAlarm: async (input) => { const saved = await upsertAlarm(input); await get().refresh(); return saved; },
  removeAlarm: async (id) => { await deleteAlarm(id); await get().refresh(); },
  toggleAlarm: async (id, enabled) => { await setAlarmEnabled(id, enabled); await get().refresh(); },

  setGoal: async (input) => {
    await saveGoal(input);
    await setPrefs({ sleepGoalMinutes: input.targetSleepMinutes, targetBedtime: input.targetBedtime, targetWakeTime: input.targetWakeTime });
    await get().refresh();
  },

  wipeAllData: async () => {
    await clearAllData();
    const derived = derive([], [], DEFAULT_PREFS.sleepGoalMinutes);
    useAppStore.setState({
      ready: true,
      loading: false,
      prefs: { ...DEFAULT_PREFS },
      sessions: [],
      journal: [],
      alarms: [],
      goal: null,
      ...derived,
    });
  },
}));

// selectors/helpers
export const useDebt = () => {
  const sessions = useAppStore((s) => s.sessions);
  const goalMinutes = useAppStore((s) => s.goal?.targetSleepMinutes ?? s.prefs.sleepGoalMinutes);
  return computeSleepDebt(sessions, goalMinutes);
};
export const useCircadian = () => {
  const sessions = useAppStore((s) => s.sessions);
  return computeCircadian(sessions);
};
