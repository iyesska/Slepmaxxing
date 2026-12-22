import type { SleepSession, SleepScoreBreakdown } from '../../core/types';
import { SCORE_WEIGHTS, MIN_SESSIONS_FOR_REGULARITY } from '../../core/constants';
import { clamp, average, circularStdDevMinutes, timeOfDayMinutesFromIso } from '../../core/utils';
import { sessionsInLastDays } from '../sleep/metrics';

function scoreDuration(avgMinutes: number, goalMinutes: number): number {
  if (goalMinutes <= 0) return 0;
  const ratio = avgMinutes / goalMinutes;
  if (ratio >= 1) {
    // gentle penalty for oversleeping beyond 150%
    if (ratio <= 1.1) return 100;
    return clamp(100 - ((ratio - 1.1) / 0.4) * 30, 70, 100);
  }
  // 0.5 -> 0, 1.0 -> 100
  return clamp(((ratio - 0.5) / 0.5) * 100, 0, 100);
}

function scoreEfficiency(efficiencyPct: number): number {
  // 60% -> 0, 90%+ -> 100
  return clamp(((efficiencyPct - 60) / 30) * 100, 0, 100);
}

function scoreRegularity(sessions: SleepSession[]): { value: number | null; detail: string } {
  const recent = sessionsInLastDays(sessions, 7).slice(0, 14);
  if (recent.length < MIN_SESSIONS_FOR_REGULARITY) {
    return { value: null, detail: `Se necesitan ${MIN_SESSIONS_FOR_REGULARITY} noches para calcular regularidad.` };
  }
  const bedtimes = recent.map((s) => timeOfDayMinutesFromIso(s.startAt));
  const waketimes = recent.map((s) => timeOfDayMinutesFromIso(s.endAt));
  const bedStd = circularStdDevMinutes(bedtimes) ?? 180;
  const wakeStd = circularStdDevMinutes(waketimes) ?? 180;
  const combined = bedStd * 0.6 + wakeStd * 0.4;
  // <=20 min std -> 100, >=180 -> 0
  const value = clamp(100 - ((combined - 20) / 160) * 100, 0, 100);
  return { value, detail: `Variación aprox. al dormir: ${Math.round(bedStd)} min; al despertar: ${Math.round(wakeStd)} min.` };
}

function scoreContinuity(sessions: SleepSession[]): number {
  const recent = sessionsInLastDays(sessions, 7);
  if (!recent.length) return 0;
  const penalties = recent.map((s) => s.interruptionsCount * 8 + s.interruptionMinutes * 0.5);
  const avgPenalty = average(penalties) ?? 0;
  return clamp(100 - avgPenalty, 0, 100);
}

function scoreDebt(sessions: SleepSession[], goalMinutes: number): { value: number; deficitMinutes: number } {
  const recent = sessionsInLastDays(sessions, 7);
  const deficit = recent.reduce((acc, s) => acc + Math.max(0, goalMinutes - s.durationMinutes), 0);
  // 0 deficit -> 100, 600 min (10h) -> 0
  const value = clamp(100 - (deficit / 600) * 100, 0, 100);
  return { value, deficitMinutes: deficit };
}

export function computeSleepScore(sessions: SleepSession[], goalMinutes: number): SleepScoreBreakdown {
  const explanation: string[] = [];
  if (!sessions.length) {
    return {
      total: null,
      duration: null, efficiency: null, regularity: null, continuity: null, debt: null,
      weightsUsed: { ...SCORE_WEIGHTS },
      insufficientData: true,
      sampleSize: 0,
      explanation: ['Registra al menos una sesión de sueño para ver tu Sleep Score.'],
    };
  }

  const recent7 = sessionsInLastDays(sessions, 7);
  const base = recent7.length ? recent7 : sessions.slice(0, 7);
  const avgDuration = average(base.map((s) => s.durationMinutes)) ?? 0;
  const avgEfficiency = average(base.map((s) => (s.timeInBedMinutes > 0 ? (s.durationMinutes / s.timeInBedMinutes) * 100 : 0))) ?? 0;

  const duration = scoreDuration(avgDuration, goalMinutes);
  const efficiency = scoreEfficiency(avgEfficiency);
  const regularity = scoreRegularity(sessions);
  const continuity = scoreContinuity(sessions);
  const debt = scoreDebt(sessions, goalMinutes);

  explanation.push(`Duración promedio (7 días): ${Math.round(avgDuration)} min (meta ${goalMinutes} min).`);
  explanation.push(`Eficiencia promedio: ${Math.round(avgEfficiency)}%.`);
  explanation.push(regularity.detail);
  explanation.push('Continuidad: promedio de interrupciones/tiempo despierto en 7 días.');
  explanation.push(`Deuda reciente (7 días): ${Math.round(debt.deficitMinutes)} min acumulados.`);

  const components: Array<[keyof typeof SCORE_WEIGHTS, number | null]> = [
    ['duration', duration],
    ['efficiency', efficiency],
    ['regularity', regularity.value],
    ['continuity', continuity],
    ['debt', debt.value],
  ];

  const available = components.filter(([, v]) => v != null) as Array<[keyof typeof SCORE_WEIGHTS, number]>;
  const totalWeight = available.reduce((acc, [k]) => acc + SCORE_WEIGHTS[k], 0);
  const weighted = totalWeight > 0
    ? available.reduce((acc, [k, v]) => acc + v * SCORE_WEIGHTS[k], 0) / totalWeight
    : null;

  const weightsUsed = { duration: 0, efficiency: 0, regularity: 0, continuity: 0, debt: 0 };
  for (const [k] of available) weightsUsed[k] = SCORE_WEIGHTS[k];

  return {
    total: weighted == null ? null : Math.round(weighted),
    duration: Math.round(duration),
    efficiency: Math.round(efficiency),
    regularity: regularity.value == null ? null : Math.round(regularity.value),
    continuity: Math.round(continuity),
    debt: Math.round(debt.value),
    weightsUsed,
    insufficientData: available.length !== components.length,
    sampleSize: base.length,
    explanation,
  };
}
