import React, { useMemo } from 'react';
import { ScrollView, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore, useDebt, useCircadian } from '../../src/store/useAppStore';
import { colors, spacing } from '../../src/ui/theme/tokens';
import { Card, SectionTitle, PrimaryButton, StatPill, EmptyState } from '../../src/ui/components/ui';
import { ScoreRing } from '../../src/ui/components/ScoreRing';
import { formatDuration, formatClock, formatDateShort, average, localDateFromIso } from '../../src/core/utils';
import { sessionsInLastDays } from '../../src/domain/sleep/metrics';
import { computeStreaks } from '../../src/domain/sleep/streaks';

function greeting(name: string) {
  const h = new Date().getHours();
  const base = h < 12 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
  return name ? `${base}, ${name}` : base;
}

function scoreTone(v: number | null) {
  if (v == null) return colors.textDim;
  if (v >= 75) return colors.success;
  if (v >= 55) return colors.warn;
  return colors.danger;
}

function ScoreBar({ label, value, weight }: { label: string; value: number | null; weight: number }) {
  const pct = value == null ? 0 : Math.max(0, Math.min(100, value));
  return (
    <View style={styles.scoreBarRow}>
      <View style={styles.scoreBarHeader}>
        <Text style={styles.scoreBarLabel}>{label}</Text>
        <Text style={[styles.scoreBarValue, { color: scoreTone(value) }]}>{value == null ? '—' : `${value}/100`}</Text>
      </View>
      <View style={styles.scoreBarTrack}>
        <View style={[styles.scoreBarFill, { width: `${pct}%`, backgroundColor: scoreTone(value) }]} />
      </View>
      <Text style={styles.scoreBarWeight}>Peso {weight}%</Text>
    </View>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const prefs = useAppStore((s) => s.prefs);
  const sessions = useAppStore((s) => s.sessions);
  const score = useAppStore((s) => s.score);
  const insights = useAppStore((s) => s.insights);
  const debt = useDebt();
  const circadian = useCircadian();

  const last = sessions[0];
  const recent7 = useMemo(() => sessionsInLastDays(sessions, 7), [sessions]);
  const avg7 = average(recent7.map((s) => s.durationMinutes));
  const consistency = circadian.consistencyScore;
  const streaks = useMemo(() => computeStreaks(sessions, prefs.sleepGoalMinutes), [sessions, prefs.sleepGoalMinutes]);

  return (
    <ScrollView keyboardShouldPersistTaps="handled" style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>SLEPMAXXING</Text>
          <Text style={styles.greeting}>{greeting(prefs.userName)}</Text>
          <Text style={styles.sub}>Tu descanso, con datos reales y claridad.</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => router.push('/sleep/new')}>
          <Ionicons name="add" size={24} color="#08211D" />
        </TouchableOpacity>
      </View>

      <View style={styles.quickRow}>
        <PrimaryButton label="Registrar sueño" onPress={() => router.push('/sleep/new')} style={{ flex: 1 }} />
        <PrimaryButton label="Diario de hoy" variant="ghost" onPress={() => router.push('/(tabs)/journal')} style={{ flex: 1 }} />
      </View>

      <Card style={styles.heroCard}>
        <View style={styles.heroRow}>
          <ScoreRing score={score.total} />
          <View style={styles.heroMeta}>
            <Text style={styles.heroLabel}>Última noche</Text>
            {last ? (
              <>
                <Text style={styles.heroValue}>{formatDuration(last.durationMinutes)}</Text>
                <Text style={styles.heroMuted}>{formatClock(last.startAt)} → {formatClock(last.endAt)}</Text>
                <Text style={styles.heroMuted}>Eficiencia {last.timeInBedMinutes > 0 ? Math.round((last.durationMinutes / last.timeInBedMinutes) * 100) : 0}%</Text>
              </>
            ) : (
              <Text style={styles.heroMuted}>Aún no hay sesiones. Registra tu primera noche.</Text>
            )}
          </View>
        </View>
        {score.insufficientData && score.total != null ? (
          <Text style={styles.note}>Puntuación basada en datos parciales ({score.sampleSize} noche(s)).</Text>
        ) : null}
      </Card>

      <SectionTitle title="Desglose del score" subtitle="Cómo se calcula tu puntuación (transparente)." />
      <Card style={{ gap: 14 }}>
        <ScoreBar label="Duración" value={score.duration} weight={35} />
        <ScoreBar label="Eficiencia" value={score.efficiency} weight={20} />
        <ScoreBar label="Regularidad" value={score.regularity} weight={20} />
        <ScoreBar label="Continuidad" value={score.continuity} weight={15} />
        <ScoreBar label="Deuda" value={score.debt} weight={10} />
        <Text style={styles.note}>Basado en tus últimas noches registradas. No es un diagnóstico médico.</Text>
      </Card>

      <SectionTitle title="Resumen rápido" subtitle="Los indicadores que más importan hoy." />
      <View style={styles.pillsRow}>
        <StatPill label="Promedio 7d" value={avg7 == null ? '—' : formatDuration(avg7)} tone={avg7 != null && avg7 >= prefs.sleepGoalMinutes * 0.95 ? 'good' : 'warn'} />
        <StatPill label="Deuda 7d" value={formatDuration(debt.last7DeficitMinutes)} tone={debt.last7DeficitMinutes === 0 ? 'good' : debt.last7DeficitMinutes < 180 ? 'warn' : 'bad'} />
        <StatPill label="Consistencia" value={consistency == null ? '—' : `${consistency}/100`} tone={consistency == null ? 'default' : consistency >= 70 ? 'good' : consistency >= 45 ? 'warn' : 'bad'} />
        <StatPill label="Racha" value={`${streaks.currentLogStreak}d`} tone={streaks.currentLogStreak >= 3 ? 'good' : streaks.currentLogStreak > 0 ? 'warn' : 'default'} />
      </View>

      <SectionTitle title="Ritmo circadiano" subtitle="Regularidad de tus horarios en los últimos 14 días." />
      <Card>
        {circadian.sampleSize < 3 ? (
          <Text style={styles.bodyMuted}>Necesitas al menos 3 noches para ver tu ritmo. {circadian.sampleSize > 0 ? `Llevas ${circadian.sampleSize}.` : ''}</Text>
        ) : (
          <View style={styles.circadianGrid}>
            <View style={styles.circadianItem}><Text style={styles.cLabel}>Hora media de dormir</Text><Text style={styles.cValue}>{circadian.avgBedtimeHHMM ?? '—'}</Text></View>
            <View style={styles.circadianItem}><Text style={styles.cLabel}>Hora media de despertar</Text><Text style={styles.cValue}>{circadian.avgWakeTimeHHMM ?? '—'}</Text></View>
            <View style={styles.circadianItem}><Text style={styles.cLabel}>Variación al dormir</Text><Text style={styles.cValue}>{circadian.bedtimeStdMinutes == null ? '—' : `±${circadian.bedtimeStdMinutes} min`}</Text></View>
            <View style={styles.circadianItem}><Text style={styles.cLabel}>Estado</Text><Text style={[styles.cValue, { color: circadian.label === 'consistente' ? colors.success : circadian.label === 'moderada' ? colors.warn : colors.danger, textTransform: 'capitalize' }]}>{circadian.label}</Text></View>
          </View>
        )}
      </Card>

      <SectionTitle title="Recomendaciones de hoy" subtitle="Reglas transparentes, no diagnósticos médicos." />
      {insights.length === 0 ? (
        <EmptyState title="Aún no hay suficientes datos" body="Registra más días para ver recomendaciones personalizadas." />
      ) : (
        <View style={{ gap: 10 }}>
          {insights.slice(0, 2).map((ins) => (
            <Card key={ins.id} style={styles.insightCard}>
              <View style={styles.insightHeader}>
                <View style={[styles.insightDot, { backgroundColor: ins.type === 'positive' ? colors.success : ins.type === 'warning' ? colors.warn : colors.primary }]} />
                <Text style={styles.insightTitle}>{ins.title}</Text>
              </View>
              <Text style={styles.insightBody}>{ins.body}</Text>
              {ins.evidence ? <Text style={styles.insightEvidence}>{ins.evidence}</Text> : null}
            </Card>
          ))}
        </View>
      )}

      <SectionTitle title="Últimas sesiones" subtitle="Tu historial reciente, de un vistazo." />
      {sessions.length === 0 ? (
        <EmptyState title="Sin sesiones" body="No hay sesiones todavía." actionLabel="Registrar mi primera noche" onAction={() => router.push('/sleep/new')} />
      ) : (
        <View style={{ gap: 10 }}>
          {sessions.slice(0, 3).map((s) => (
            <TouchableOpacity key={s.id} onPress={() => router.push(`/sleep/${s.id}`)} activeOpacity={0.85}>
              <Card style={styles.sessionRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sessionDate}>{formatDateShort(localDateFromIso(s.endAt))}</Text>
                  <Text style={styles.sessionMeta}>{formatClock(s.startAt)} → {formatClock(s.endAt)} · {s.source === 'manual' ? 'Manual' : 'Importado'}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.sessionDuration}>{formatDuration(s.durationMinutes)}</Text>
                  <Text style={styles.sessionEff}>{s.timeInBedMinutes > 0 ? Math.round((s.durationMinutes / s.timeInBedMinutes) * 100) : 0}% efic.</Text>
                </View>
              </Card>
            </TouchableOpacity>
          ))}
          {sessions.length > 3 ? <PrimaryButton label="Ver todo el historial" variant="ghost" onPress={() => router.push('/(tabs)/sleep')} /> : null}
        </View>
      )}

      <View style={{ height: 28 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingTop: spacing.md, gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  eyebrow: { color: colors.primary, fontSize: 12, fontWeight: '700', letterSpacing: 1.2, marginBottom: 6 },
  greeting: { color: colors.text, fontSize: 28, fontWeight: '800' },
  sub: { color: colors.textMuted, fontSize: 14, marginTop: 4 },
  addBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  quickRow: { flexDirection: 'row', gap: 10 },
  heroCard: { paddingVertical: spacing.xl },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  heroMeta: { flex: 1 },
  heroLabel: { color: colors.textMuted, fontSize: 13, marginBottom: 4 },
  heroValue: { color: colors.text, fontSize: 28, fontWeight: '800' },
  heroMuted: { color: colors.textMuted, fontSize: 13, marginTop: 4 },
  note: { color: colors.textDim, fontSize: 12, marginTop: 4, lineHeight: 17 },
  pillsRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  bodyMuted: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  circadianGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  circadianItem: { width: '46%' },
  cLabel: { color: colors.textMuted, fontSize: 12, marginBottom: 4 },
  cValue: { color: colors.text, fontSize: 18, fontWeight: '700' },
  link: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  insightCard: { gap: 8 },
  insightHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  insightDot: { width: 8, height: 8, borderRadius: 4 },
  insightTitle: { color: colors.text, fontSize: 15, fontWeight: '700', flex: 1 },
  insightBody: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  insightEvidence: { color: colors.textDim, fontSize: 12, lineHeight: 17, marginTop: 2 },
  sessionRow: { flexDirection: 'row', alignItems: 'center' },
  sessionDate: { color: colors.text, fontSize: 15, fontWeight: '700', textTransform: 'capitalize' },
  sessionMeta: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
  sessionDuration: { color: colors.primary, fontSize: 18, fontWeight: '800' },
  sessionEff: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
  scoreBarRow: { gap: 6 },
  scoreBarHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scoreBarLabel: { color: colors.text, fontSize: 14, fontWeight: '600' },
  scoreBarValue: { fontSize: 13, fontWeight: '700' },
  scoreBarTrack: { height: 8, backgroundColor: colors.borderSoft, borderRadius: 999, overflow: 'hidden' },
  scoreBarFill: { height: 8, borderRadius: 999 },
  scoreBarWeight: { color: colors.textDim, fontSize: 11 },
});
