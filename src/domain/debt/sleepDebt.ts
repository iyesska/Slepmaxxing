import type { SleepSession } from '../../core/types';
import { sessionsInLastDays, averageSleepMinutes } from '../sleep/metrics';

export interface SleepDebtResult {
  goalMinutes: number;
  last7DeficitMinutes: number;
  last14DeficitMinutes: number;
  last30DeficitMinutes: number;
  avg7Minutes: number | null;
  avg30Minutes: number | null;
  recoveryNights: number; // nights at +30min to recover last7 deficit
}

export function computeSleepDebt(sessions: SleepSession[], goalMinutes: number): SleepDebtResult {
  const deficitFor = (days: number) =>
    sessionsInLastDays(sessions, days).reduce((acc, s) => acc + Math.max(0, goalMinutes - s.durationMinutes), 0);

  const last7DeficitMinutes = deficitFor(7);
  const last14DeficitMinutes = deficitFor(14);
  const last30DeficitMinutes = deficitFor(30);
  const avg7Minutes = averageSleepMinutes(sessionsInLastDays(sessions, 7));
  const avg30Minutes = averageSleepMinutes(sessionsInLastDays(sessions, 30));

  return {
    goalMinutes,
    last7DeficitMinutes,
    last14DeficitMinutes,
    last30DeficitMinutes,
    avg7Minutes,
    avg30Minutes,
    recoveryNights: last7DeficitMinutes <= 0 ? 0 : Math.ceil(last7DeficitMinutes / 30),
  };
}
