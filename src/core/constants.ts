export const DEFAULT_PREFS = {
  hasOnboarded: false,
  userName: '',
  sleepGoalMinutes: 480,
  targetBedtime: '23:00',
  targetWakeTime: '07:00',
  reminderMorningEnabled: false,
  reminderEveningEnabled: false,
  reminderMorningTime: '08:00',
  reminderEveningTime: '22:30',
} as const;

export const SCORE_WEIGHTS = {
  duration: 35,
  efficiency: 20,
  regularity: 20,
  continuity: 15,
  debt: 10,
} as const;

export const MIN_SESSIONS_FOR_SCORE = 1;
export const MIN_SESSIONS_FOR_REGULARITY = 3;
export const MIN_SESSIONS_FOR_TRENDS = 5;
