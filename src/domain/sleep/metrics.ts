import type { SleepSession } from '../../core/types';
import { minutesBetween, clamp } from '../../core/utils';

export function computeSessionMetrics(startAt: string, endAt: string, interruptionMinutes: number) {
  const timeInBedMinutes = minutesBetween(startAt, endAt);
  const durationMinutes = clamp(timeInBedMinutes - Math.max(0, interruptionMinutes), 0, 24 * 60);
  const efficiency = timeInBedMinutes > 0 ? (durationMinutes / timeInBedMinutes) * 100 : 0;
  return { timeInBedMinutes, durationMinutes, efficiency };
}

export function sessionEfficiency(session: Pick<SleepSession, 'durationMinutes' | 'timeInBedMinutes'>): number {
  if (session.timeInBedMinutes <= 0) return 0;
  return (session.durationMinutes / session.timeInBedMinutes) * 100;
}

export function isValidSessionRange(startAt: string, endAt: string): boolean {
  const s = new Date(startAt).getTime();
  const e = new Date(endAt).getTime();
  return Number.isFinite(s) && Number.isFinite(e) && e > s && e - s < 24 * 60 * 60 * 1000;
}

export function sortSessionsDesc<T extends { startAt: string }>(sessions: T[]): T[] {
  return [...sessions].sort((a, b) => new Date(b.startAt).getTime() - new Date(a.startAt).getTime());
}

export function sessionsInLastDays(sessions: SleepSession[], days: number, now = new Date()): SleepSession[] {
  const cutoff = now.getTime() - days * 24 * 60 * 60 * 1000;
  return sessions.filter((s) => new Date(s.endAt).getTime() >= cutoff);
}

export function averageSleepMinutes(sessions: SleepSession[]): number | null {
  if (!sessions.length) return null;
  return sessions.reduce((acc, s) => acc + s.durationMinutes, 0) / sessions.length;
}

