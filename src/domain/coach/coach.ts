import type { SleepSession, JournalEntry, CoachInsight, SleepScoreBreakdown } from '../../core/types';
import { computeSleepDebt } from '../debt/sleepDebt';
import { computeCircadian } from '../circadian/circadian';
import { sessionsInLastDays } from '../sleep/metrics';
import { average, formatDuration, localDateFromIso } from '../../core/utils';

export function generateCoachInsights(params: {
  sessions: SleepSession[];
  journal: JournalEntry[];
  goalMinutes: number;
  score: SleepScoreBreakdown;
}): CoachInsight[] {
  const { sessions, journal, goalMinutes, score } = params;
  const insights: CoachInsight[] = [];
  const recent7 = sessionsInLastDays(sessions, 7);
  const recent14 = sessionsInLastDays(sessions, 14);
  const debt = computeSleepDebt(sessions, goalMinutes);
  const circadian = computeCircadian(sessions);

  if (sessions.length === 0) {
    return [{
      id: 'no-data',
      type: 'info',
      title: 'Empieza con un registro',
      body: 'Registra tu primera noche para que Slepmaxxing pueda calcular tu Sleep Score y darte recomendaciones personalizadas.',
      evidence: 'Sin sesiones registradas todavía.',
    }];
  }

  if (debt.last7DeficitMinutes > 0) {
    const sev = debt.last7DeficitMinutes >= 300 ? 'warning' : 'tip';
    insights.push({
      id: 'debt-7d',
      type: sev,
      title: 'Deuda de sueño reciente',
      body: `Has acumulado ${formatDuration(debt.last7DeficitMinutes)} de deuda en los últimos 7 días. Intenta adelantar tu hora de dormir 20-30 min durante ${debt.recoveryNights} noches para recuperarte gradualmente.`,
      evidence: `Promedio 7 días: ${debt.avg7Minutes == null ? '—' : formatDuration(debt.avg7Minutes)}. Meta: ${formatDuration(goalMinutes)}.`,
    });
  } else if (recent7.length >= 3) {
    insights.push({
      id: 'debt-ok',
      type: 'positive',
      title: 'Meta de sueño cumplida',
      body: 'En los últimos 7 días estás alcanzando tu meta de sueño. Mantener la consistencia es lo que más mejora la recuperación.',
      evidence: `Promedio 7 días: ${debt.avg7Minutes == null ? '—' : formatDuration(debt.avg7Minutes)} (meta ${formatDuration(goalMinutes)}).`,
    });
  }

  if (circadian.label === 'irregular' && circadian.bedtimeStdMinutes != null) {
    insights.push({
      id: 'circadian-irregular',
      type: 'warning',
      title: 'Horario irregular',
      body: 'Tu hora de dormir varía bastante. Intenta mantener una ventana de 30 minutos para acostarte y despertar, incluso fines de semana.',
      evidence: `Variación al dormir: ~${circadian.bedtimeStdMinutes} min. Variación al despertar: ~${circadian.waketimeStdMinutes ?? '—'} min (${circadian.sampleSize} noches).`,
    });
  } else if (circadian.label === 'consistente') {
    insights.push({
      id: 'circadian-good',
      type: 'positive',
      title: 'Ritmo consistente',
      body: 'Tu horario de sueño es estable. Esta regularidad ayuda a tu ritmo circadiano y mejora la calidad del descanso.',
      evidence: `Consistencia: ${circadian.consistencyScore}/100 (${circadian.sampleSize} noches).`,
    });
  }

  const avgInterruptionMin = average(recent7.map((s) => s.interruptionMinutes));
  if (avgInterruptionMin != null && avgInterruptionMin >= 20) {
    insights.push({
      id: 'interruptions',
      type: 'tip',
      title: 'Interrupciones frecuentes',
      body: 'Estás pasando tiempo despierto durante la noche. Revisa ruido, luz, temperatura y bebidas antes de dormir; si persiste, considera comentarlo con un profesional.',
      evidence: `Promedio de minutos despierto en noche (7 días): ${Math.round(avgInterruptionMin)} min.`,
    });
  }

  const journalByDate = new Map(journal.map((j) => [j.date, j]));
  const sessionsWithJournal = recent14.filter((s) => journalByDate.has(localDateFromIso(s.startAt)) || journalByDate.has(localDateFromIso(s.endAt)));
  if (sessionsWithJournal.length >= 4) {
    const withCaffeine: number[] = [];
    const noCaffeine: number[] = [];
    const highStress: number[] = [];
    const lowStress: number[] = [];
    const exercised: number[] = [];
    const noExercise: number[] = [];

    for (const s of recent14) {
      const j = journalByDate.get(localDateFromIso(s.endAt)) ?? journalByDate.get(localDateFromIso(s.startAt));
      if (!j) continue;
      if ((j.caffeineMg ?? 0) >= 100) withCaffeine.push(s.durationMinutes); else noCaffeine.push(s.durationMinutes);
      if (j.stress >= 4) highStress.push(s.durationMinutes); else if (j.stress <= 2) lowStress.push(s.durationMinutes);
      if ((j.exerciseMinutes ?? 0) >= 20) exercised.push(s.durationMinutes); else noExercise.push(s.durationMinutes);
    }

    const diff = (a: number[], b: number[]) => (average(a) != null && average(b) != null) ? (average(a)! - average(b)!) : null;

    const caffeineDiff = diff(noCaffeine, withCaffeine);
    if (caffeineDiff != null && caffeineDiff >= 20 && withCaffeine.length >= 2 && noCaffeine.length >= 2) {
      insights.push({
        id: 'caffeine-correlation',
        type: 'tip',
        title: 'Cafeína y duración',
        body: 'En los días con cafeína alta dormiste menos en promedio. Prueba evitar cafeína 6-8 horas antes de dormir.',
        evidence: `Con cafeína alta: ${formatDuration(average(withCaffeine)!)}. Con poca/ninguna: ${formatDuration(average(noCaffeine)!)} (observación, no causalidad).`,
      });
    }

    const stressDiff = diff(lowStress, highStress);
    if (stressDiff != null && stressDiff >= 20 && highStress.length >= 2 && lowStress.length >= 2) {
      insights.push({
        id: 'stress-correlation',
        type: 'tip',
        title: 'Estrés y sueño',
        body: 'En días de estrés alto tu sueño tiende a ser más corto. Una rutina de desconexión (respiración, lectura, luz baja) puede ayudar.',
        evidence: `Estrés alto: ${formatDuration(average(highStress)!)}. Estrés bajo: ${formatDuration(average(lowStress)!)} (observación, no causalidad).`,
      });
    }

    const exDiff = diff(exercised, noExercise);
    if (exDiff != null && exDiff >= 15 && exercised.length >= 2 && noExercise.length >= 2) {
      insights.push({
        id: 'exercise-correlation',
        type: 'positive',
        title: 'Ejercicio y descanso',
        body: 'Los días con actividad física se asocian a mejor duración de sueño en tus registros.',
        evidence: `Con ejercicio: ${formatDuration(average(exercised)!)}. Sin ejercicio: ${formatDuration(average(noExercise)!)} (observación, no causalidad).`,
      });
    }
  }

  if (score.total != null && score.total < 60) {
    insights.push({
      id: 'score-low',
      type: 'warning',
      title: 'Hay margen de mejora',
      body: 'Tu Sleep Score está bajo. Prioriza primero la consistencia de horario y luego la duración: son los factores con más impacto en tu puntuación.',
      evidence: `Sleep Score: ${score.total}/100. Componentes más bajos: ${lowestComponents(score)}.`,
    });
  } else if (score.total != null && score.total >= 80) {
    insights.push({
      id: 'score-good',
      type: 'positive',
      title: 'Buen momento de sueño',
      body: 'Tu puntuación general es sólida. Mantén tus hábitos actuales y cuida los días con mayor estrés o cafeína.',
      evidence: `Sleep Score: ${score.total}/100.`,
    });
  }

  return insights.slice(0, 6);
}

function lowestComponents(score: SleepScoreBreakdown): string {
  const names: Record<string, string> = { duration: 'duración', efficiency: 'eficiencia', regularity: 'regularidad', continuity: 'continuidad', debt: 'deuda' };
  const pairs = (['duration', 'efficiency', 'regularity', 'continuity', 'debt'] as const)
    .map((k) => ({ k, v: score[k] }))
    .filter((p) => typeof p.v === 'number') as { k: string; v: number }[];
  pairs.sort((a, b) => a.v - b.v);
  return pairs.slice(0, 2).map((p) => names[p.k]).join(', ') || '—';
}
