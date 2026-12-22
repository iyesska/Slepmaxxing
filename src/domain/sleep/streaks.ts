import type { SleepSession } from '../../core/types';
import { localDateFromIso, todayLocalDate, addDays, average } from '../../core/utils';

export interface SleepStreaks {
  currentLogStreak: number;
  bestLogStreak: number;
  goalStreak7: number; // nights in last 7 that hit >= 90% goal
  goalHitsLast7: number;
  goalHitsLast30: number;
}

function uniqueDates(sessions: SleepSession[]): Set<string> {
  const s = new Set<string>();
  for (const sess of sessions) s.add(localDateFromIso(sess.endAt));
  return s;
}

export function computeStreaks(sessions: SleepSession[], goalMinutes: number): SleepStreaks {
  const dates = uniqueDates(sessions);
  const today = todayLocalDate();

  // current log streak ending today or yesterday
  let currentLogStreak = 0;
  let cursor = dates.has(today) ? today : (dates.has(addDays(today, -1)) ? addDays(today, -1) : null);
  while (cursor && dates.has(cursor)) {
    currentLogStreak += 1;
    cursor = addDays(cursor, -1);
  }

  // best streak over all dates
  const sorted = Array.from(dates).sort();
  let bestLogStreak = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    if (prev && d === addDays(prev, 1)) run += 1;
    else run = 1;
    if (run > bestLogStreak) bestLogStreak = run;
    prev = d;
  }

  const byDate = new Map<string, SleepSession[]>();
  for (const s of sessions) {
    const d = localDateFromIso(s.endAt);
    const arr = byDate.get(d) ?? [];
    arr.push(s);
    byDate.set(d, arr);
  }
  const hit = (d: string) => {
    const arr = byDate.get(d) ?? [];
    const total = arr.reduce((a, s) => a + s.durationMinutes, 0);
    return total >= goalMinutes * 0.9;
  };

  let goalHitsLast7 = 0;
  let goalHitsLast30 = 0;
  for (let i = 0; i < 30; i++) {
    const d = addDays(today, -i);
    if (hit(d)) {
      goalHitsLast30 += 1;
      if (i < 7) goalHitsLast7 += 1;
    }
  }

  // consecutive goal-hit streak ending today/yesterday
  let goalStreak7 = 0;
  let cursor2 = hit(today) ? today : (hit(addDays(today, -1)) ? addDays(today, -1) : null);
  while (cursor2 && hit(cursor2)) {
    goalStreak7 += 1;
    cursor2 = addDays(cursor2, -1);
  }

  return { currentLogStreak, bestLogStreak, goalStreak7, goalHitsLast7, goalHitsLast30 };
}

export interface WeekSummary {
  thisWeekAvg: number | null;
  lastWeekAvg: number | null;
  deltaMinutes: number | null;
  thisWeekCount: number;
  goalHitRate7: number; // 0-100
}

export function computeWeekSummary(sessions: SleepSession[], goalMinutes: number): WeekSummary {
  const today = todayLocalDate();
  const thisWeek: number[] = [];
  const lastWeek: number[] = [];
  let goalHits = 0;

  for (let i = 0; i < 7; i++) {
    const d = addDays(today, -i);
    const daySessions = sessions.filter((s) => localDateFromIso(s.endAt) === d);
    const total = daySessions.reduce((a, s) => a + s.durationMinutes, 0);
    if (daySessions.length) {
      thisWeek.push(total);
      if (total >= goalMinutes * 0.9) goalHits += 1;
    }
  }
  for (let i = 7; i < 14; i++) {
    const d = addDays(today, -i);
    const daySessions = sessions.filter((s) => localDateFromIso(s.endAt) === d);
    const total = daySessions.reduce((a, s) => a + s.durationMinutes, 0);
    if (daySessions.length) lastWeek.push(total);
  }

  const thisWeekAvg = average(thisWeek);
  const lastWeekAvg = average(lastWeek);
  return {
    thisWeekAvg,
    lastWeekAvg,
    deltaMinutes: thisWeekAvg != null && lastWeekAvg != null ? Math.round(thisWeekAvg - lastWeekAvg) : null,
    thisWeekCount: thisWeek.length,
    goalHitRate7: Math.round((goalHits / 7) * 100),
  };
}
