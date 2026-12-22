import type { SleepSession } from '../../core/types';
import { sessionsInLastDays } from '../sleep/metrics';
import { timeOfDayMinutesFromIso, circularStdDevMinutes, average, circularMeanMinutes, minutesToHHMM } from '../../core/utils';

export interface CircadianResult {
  sampleSize: number;
  bedtimeStdMinutes: number | null;
  waketimeStdMinutes: number | null;
  avgBedtimeHHMM: string | null;
  avgWakeTimeHHMM: string | null;
  consistencyScore: number | null; // 0-100
  label: 'insuficiente' | 'irregular' | 'moderada' | 'consistente';
}

export function computeCircadian(sessions: SleepSession[]): CircadianResult {
  const recent = sessionsInLastDays(sessions, 14);
  if (recent.length < 3) {
    return { sampleSize: recent.length, bedtimeStdMinutes: null, waketimeStdMinutes: null, avgBedtimeHHMM: null, avgWakeTimeHHMM: null, consistencyScore: null, label: 'insuficiente' };
  }
  const bed = recent.map((s) => timeOfDayMinutesFromIso(s.startAt));
  const wake = recent.map((s) => timeOfDayMinutesFromIso(s.endAt));
  const bedtimeStdMinutes = circularStdDevMinutes(bed);
  const waketimeStdMinutes = circularStdDevMinutes(wake);
  const avgBed = circularMeanMinutes(bed);
  const avgWake = circularMeanMinutes(wake);
  const combined = (bedtimeStdMinutes ?? 180) * 0.6 + (waketimeStdMinutes ?? 180) * 0.4;
  const consistencyScore = Math.max(0, Math.min(100, Math.round(100 - ((combined - 20) / 160) * 100)));
  let label: CircadianResult['label'] = 'irregular';
  if (consistencyScore >= 75) label = 'consistente';
  else if (consistencyScore >= 45) label = 'moderada';
  return {
    sampleSize: recent.length,
    bedtimeStdMinutes: bedtimeStdMinutes == null ? null : Math.round(bedtimeStdMinutes),
    waketimeStdMinutes: waketimeStdMinutes == null ? null : Math.round(waketimeStdMinutes),
    avgBedtimeHHMM: avgBed == null ? null : minutesToHHMM(Math.round(avgBed)),
    avgWakeTimeHHMM: avgWake == null ? null : minutesToHHMM(Math.round(avgWake)),
    consistencyScore,
    label,
  };
}

export function socialJetLagMinutes(sessions: SleepSession[]): number | null {
  // simple approximation: difference between weekday and weekend avg midpoint
  const recent = sessionsInLastDays(sessions, 14);
  const weekdays: number[] = [];
  const weekends: number[] = [];
  for (const s of recent) {
    const d = new Date(s.startAt);
    const dow = d.getDay();
    const mid = (timeOfDayMinutesFromIso(s.startAt) + timeOfDayMinutesFromIso(s.endAt) + 1440) / 2 % 1440; // rough midpoint
    if (dow === 0 || dow === 6) weekends.push(mid); else weekdays.push(mid);
  }
  if (weekdays.length < 2 || weekends.length < 1) return null;
  const a = average(weekdays);
  const b = average(weekends);
  if (a == null || b == null) return null;
  const diff = Math.abs(a - b);
  return Math.round(diff > 720 ? 1440 - diff : diff);
}
