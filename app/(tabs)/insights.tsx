import React from 'react';
import { ScrollView, View, Text, StyleSheet, Share, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppStore, useDebt, useCircadian } from '../../src/store/useAppStore';
import { colors, spacing, radius } from '../../src/ui/theme/tokens';
import { Card, SectionTitle, StatPill, PrimaryButton, EmptyState } from '../../src/ui/components/ui';
import { SleepDurationChart } from '../../src/ui/components/SleepDurationChart';
import { formatDuration, toCsvCell } from '../../src/core/utils';
import { averageSleepMinutes, sessionsInLastDays } from '../../src/domain/sleep/metrics';
import { localDateFromIso, formatDateShort } from '../../src/core/utils';
import { computeStreaks, computeWeekSummary } from '../../src/domain/sleep/streaks';

export default function InsightsScreen() {
  const router = useRouter();
  const sessions = useAppStore((s) => s.sessions);
  const journal = useAppStore((s) => s.journal);
  const score = useAppStore((s) => s.score);
  const debt = useDebt();
  const circadian = useCircadian();
  const goal = useAppStore((s) => s.goal?.targetSleepMinutes ?? s.prefs.sleepGoalMinutes);

  const last14 = sessionsInLastDays(sessions, 14);
  const avg7 = averageSleepMinutes(sessionsInLastDays(sessions, 7));
  const avg30 = averageSleepMinutes(sessionsInLastDays(sessions, 30));

  const streaks = computeStreaks(sessions, goal);
  const week = computeWeekSummary(sessions, goal);

  const chartData = [...Array(14)].map((_, idx) => {
    const d = new Date(); d.setDate(d.getDate() - (13 - idx));
    const date = d.toISOString().slice(0, 10);
    const daySessions = sessions.filter((s) => localDateFromIso(s.endAt) === date);
    const total = daySessions.reduce((a, s) => a + s.durationMinutes, 0);
    return { date, minutes: total };
  });

  const exportCsv = async () => {
    try {
      const header = ['fecha_inicio', 'fecha_fin', 'duracion_min', 'tiempo_en_cama_min', 'despertares', 'min_despierto', 'calidad_1_5', 'fuente', 'notas'];
      const rows = sessions.map((s) => [s.startAt, s.endAt, s.durationMinutes, s.timeInBedMinutes, s.interruptionsCount, s.interruptionMinutes, s.qualityRating ?? '', s.source, s.notes ?? ''].map(toCsvCell).join(','));
      const csv = [header.join(','), ...rows].join('\n');
      await Share.share({ message: csv, title: 'slepmaxxing-sueño.csv' });
    } catch (e: any) {
      Alert.alert('No se pudo exportar', e?.message ?? 'Error desconocido');
    }
  };

  const exportJournalCsv = async () => {
    try {
      const header = ['fecha', 'animo', 'energia', 'calidad_sueno', 'estres', 'cafeina_mg', 'alcohol_ud', 'ejercicio_min', 'pantalla_min', 'notas'];
      const rows = journal.map((j) => [j.date, j.mood, j.energy, j.sleepQuality, j.stress, j.caffeineMg ?? '', j.alcoholUnits ?? '', j.exerciseMinutes ?? '', j.screenBeforeBedMinutes ?? '', j.notes ?? ''].map(toCsvCell).join(','));
      const csv = [header.join(','), ...rows].join('\n');
      await Share.share({ message: csv, title: 'slepmaxxing-diario.csv' });
    } catch (e: any) {
      Alert.alert('No se pudo exportar', e?.message ?? 'Error desconocido');
    }
  };

  const exportJson = async () => {
    try {
      const payload = JSON.stringify({ exportedAt: new Date().toISOString(), app: 'Slepmaxxing', version: 1, sessions, journal, goalMinutes: goal, score }, null, 2);
      await Share.share({ message: payload, title: 'slepmaxxing-export.json' });
    } catch (e: any) {
      Alert.alert('No se pudo exportar', e?.message ?? 'Error desconocido');
    }
  };

  const deltaLabel = week.deltaMinutes == null ? '—' : `${week.deltaMinutes > 0 ? '+' : ''}${formatDuration(Math.abs(week.deltaMinutes))}`;
  const deltaTone = week.deltaMinutes == null ? 'default' : week.deltaMinutes >= 0 ? 'good' : 'warn';

  return (
    <ScrollView keyboardShouldPersistTaps="handled" style={styles.screen} contentContainerStyle={styles.content}>
      <SectionTitle title="Insights" subtitle="Tendencias reales basadas en tus registros." />

      <View style={styles.pillsRow}>
        <StatPill label="Score" value={score.total == null ? '—' : `${score.total}`} tone={score.total != null && score.total >= 75 ? 'good' : score.total != null && score.total >= 55 ? 'warn' : 'bad'} />
        <StatPill label="Promedio 7d" value={avg7 == null ? '—' : formatDuration(avg7)} tone={avg7 != null && avg7 >= goal ? 'good' : 'warn'} />
        <StatPill label="Promedio 30d" value={avg30 == null ? '—' : formatDuration(avg30)} />
        <StatPill label="Deuda 30d" value={formatDuration(debt.last30DeficitMinutes)} tone={debt.last30DeficitMinutes === 0 ? 'good' : 'warn'} />
      </View>

      <SectionTitle title="Racha y consistencia" subtitle="La constancia vale más que una noche perfecta." />
      <Card style={{ gap: 12 }}>
        <View style={styles.pillsRow}>
          <StatPill label="Racha actual" value={`${streaks.currentLogStreak} día${streaks.currentLogStreak === 1 ? '' : 's'}`} tone={streaks.currentLogStreak >= 3 ? 'good' : 'default'} />
          <StatPill label="Mejor racha" value={`${streaks.bestLogStreak} día${streaks.bestLogStreak === 1 ? '' : 's'}`} />
          <StatPill label="Meta cumplida (7d)" value={`${streaks.goalHitsLast7}/7`} tone={streaks.goalHitsLast7 >= 5 ? 'good' : streaks.goalHitsLast7 >= 3 ? 'warn' : 'bad'} />
          <StatPill label="Meta cumplida (30d)" value={`${streaks.goalHitsLast30}/30`} />
        </View>
        <Text style={styles.note}>"Meta cumplida" = dormiste al menos 90% de tu objetivo ese día.</Text>
      </Card>

      <SectionTitle title="Esta semana vs la anterior" subtitle="Comparación simple para ver dirección." />
      <Card style={{ gap: 10 }}>
        <Row label="Promedio esta semana" value={week.thisWeekAvg == null ? '—' : formatDuration(Math.round(week.thisWeekAvg))} />
        <Row label="Promedio semana pasada" value={week.lastWeekAvg == null ? '—' : formatDuration(Math.round(week.lastWeekAvg))} />
        <Row label="Cambio" value={deltaLabel} highlight={week.deltaMinutes == null ? undefined : week.deltaMinutes >= 0 ? colors.success : colors.warn} />
        <Row label="Noches registradas (7d)" value={`${week.thisWeekCount}/7`} />
        <Row label="Cumplimiento de meta (7d)" value={`${week.goalHitRate7}%`} highlight={week.goalHitRate7 >= 70 ? colors.success : week.goalHitRate7 >= 40 ? colors.warn : colors.danger} />
      </Card>

      <SectionTitle title="Duración (14 días)" subtitle="Cada barra es la sesión que terminó ese día. Línea punteada = meta." />
      <Card>
        {sessions.length === 0 ? (
          <EmptyState title="Sin datos aún" body="Registra algunas noches para ver tendencias, rachas y comparativas." actionLabel="Registrar sueño" onAction={() => router.push('/sleep/new')} />
        ) : (
          <SleepDurationChart data={chartData} goalMinutes={goal} />
        )}
      </Card>

      <SectionTitle title="Deuda y recuperación" subtitle="Estimación basada en tu meta personal." />
      <Card style={{ gap: 10 }}>
        <Row label="Meta" value={formatDuration(goal)} />
        <Row label="Promedio 7 días" value={avg7 == null ? '—' : formatDuration(avg7)} />
        <Row label="Promedio 30 días" value={avg30 == null ? '—' : formatDuration(avg30)} />
        <Row label="Deuda 7 días" value={formatDuration(debt.last7DeficitMinutes)} highlight={debt.last7DeficitMinutes > 0 ? colors.warn : colors.success} />
        <Row label="Deuda 14 días" value={formatDuration(debt.last14DeficitMinutes)} />
        <Row label="Deuda 30 días" value={formatDuration(debt.last30DeficitMinutes)} />
        <Row label="Noches para recuperar (aprox.)" value={debt.recoveryNights === 0 ? 'Al día' : `${debt.recoveryNights} noche(s) (+30 min)`} />
        <Text style={styles.note}>La deuda es una estimación. No sustituye evaluación médica.</Text>
      </Card>

      <SectionTitle title="Consistencia circadiana" />
      <Card style={{ gap: 10 }}>
        <Row label="Regularidad" value={circadian.consistencyScore == null ? '—' : `${circadian.consistencyScore}/100 (${circadian.label})`} />
        <Row label="Hora media de dormir" value={circadian.avgBedtimeHHMM ?? '—'} />
        <Row label="Hora media de despertar" value={circadian.avgWakeTimeHHMM ?? '—'} />
        <Row label="Variación al dormir" value={circadian.bedtimeStdMinutes == null ? '—' : `?${circadian.bedtimeStdMinutes} min`} />
        <Row label="Variación al despertar" value={circadian.waketimeStdMinutes == null ? '—' : `?${circadian.waketimeStdMinutes} min`} />
      </Card>

      <SectionTitle title="Exportar" subtitle="Tus datos son tuyos. Exporta cuando quieras." />
      <Card style={{ gap: 10 }}>
        <PrimaryButton label="Exportar sueño (CSV)" onPress={exportCsv} variant="ghost" />
        <PrimaryButton label="Exportar diario (CSV)" onPress={exportJournalCsv} variant="ghost" />
        <PrimaryButton label="Exportar todo (JSON)" onPress={exportJson} variant="ghost" />
        <Text style={styles.note}>Se abre la hoja para compartir/guardar el archivo en tu dispositivo.</Text>
      </Card>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, highlight ? { color: highlight } : null]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingTop: spacing.xl, gap: spacing.lg },
  pillsRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  rowLabel: { color: colors.textMuted, fontSize: 14, flex: 1 },
  rowValue: { color: colors.text, fontSize: 14, fontWeight: '700' },
  note: { color: colors.textDim, fontSize: 12, marginTop: 8, lineHeight: 17 },
});
