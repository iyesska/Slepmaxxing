import React, { useMemo } from 'react';
import { ScrollView, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore, useDebt } from '../../src/store/useAppStore';
import { colors, spacing } from '../../src/ui/theme/tokens';
import { Card, SectionTitle, PrimaryButton, StatPill, EmptyState } from '../../src/ui/components/ui';
import { formatDuration, formatClock, formatDateShort, average, localDateFromIso } from '../../src/core/utils';
import { sessionsInLastDays } from '../../src/domain/sleep/metrics';

export default function SleepScreen() {
  const router = useRouter();
  const sessions = useAppStore((s) => s.sessions);
  const goal = useAppStore((s) => s.goal?.targetSleepMinutes ?? s.prefs.sleepGoalMinutes);
  const debt = useDebt();

  const last7 = useMemo(() => sessionsInLastDays(sessions, 7), [sessions]);
  const last30 = useMemo(() => sessionsInLastDays(sessions, 30), [sessions]);
  const avg7 = average(last7.map((s) => s.durationMinutes));
  const avg30 = average(last30.map((s) => s.durationMinutes));

  return (
    <ScrollView keyboardShouldPersistTaps="handled" style={styles.screen} contentContainerStyle={styles.content}>
      <SectionTitle title="Tu sueño" subtitle="Historial de sesiones y métricas clave." right={<TouchableOpacity style={styles.addSmall} onPress={() => router.push('/sleep/new')}><Ionicons name="add" size={20} color="#08211D" /></TouchableOpacity>} />

      <View style={styles.pillsRow}>
        <StatPill label="Promedio 7d" value={avg7 == null ? 'â€”' : formatDuration(avg7)} tone={avg7 != null && avg7 >= goal ? 'good' : 'warn'} />
        <StatPill label="Promedio 30d" value={avg30 == null ? 'â€”' : formatDuration(avg30)} tone={avg30 != null && avg30 >= goal ? 'good' : 'warn'} />
        <StatPill label="Deuda total 7d" value={formatDuration(debt.last7DeficitMinutes)} tone={debt.last7DeficitMinutes === 0 ? 'good' : 'bad'} />
      </View>

      <Card>
        <Text style={styles.goalLabel}>Meta actual</Text>
        <Text style={styles.goalValue}>{formatDuration(goal)}</Text>
        <Text style={styles.goalHint}>Ajusta tu meta en Perfil. Las recomendaciones y el score usan esta meta.</Text>
      </Card>

      <SectionTitle title="Historial" subtitle={`${sessions.length} sesión(es) registradas.`} />
      {sessions.length === 0 ? (
        <EmptyState title="Sin sesiones todavía" body="Registra a qué hora te dormiste y despertaste. Puedes editarla después." actionLabel="Registrar sueño" onAction={() => router.push('/sleep/new')} />
      ) : (
        <View style={{ gap: 10 }}>
          {sessions.map((s) => {
            const eff = s.timeInBedMinutes > 0 ? Math.round((s.durationMinutes / s.timeInBedMinutes) * 100) : 0;
            const meets = s.durationMinutes >= goal * 0.95;
            return (
              <TouchableOpacity key={s.id} onPress={() => router.push(`/sleep/${s.id}`)} activeOpacity={0.85}>
                <Card style={styles.row}>
                  <View style={[styles.badge, { backgroundColor: meets ? colors.primarySoft : colors.warnSoft, borderColor: meets ? colors.primary + '55' : colors.warn + '55' }]}>
                    <Text style={[styles.badgeText, { color: meets ? colors.primary : colors.warn }]}>{new Date(s.endAt).toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '').toUpperCase()}</Text>
                    <Text style={[styles.badgeDay, { color: meets ? colors.primary : colors.warn }]}>{new Date(s.endAt).getDate()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{formatDateShort(localDateFromIso(s.endAt))}</Text>
                    <Text style={styles.rowMeta}>{formatClock(s.startAt)} â†’ {formatClock(s.endAt)}</Text>
                    <Text style={styles.rowMeta}>{eff}% eficiencia · {s.interruptionsCount} interrupción(es){s.source !== 'manual' ? ` · ${s.source}` : ''}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.rowDuration}>{formatDuration(s.durationMinutes)}</Text>
                    <Ionicons name="chevron-forward" size={16} color={colors.textDim} style={{ marginTop: 8 }} />
                  </View>
                </Card>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
      <View style={{ height: 28 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.lg },
  addSmall: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  pillsRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  goalLabel: { color: colors.textMuted, fontSize: 13 },
  goalValue: { color: colors.text, fontSize: 28, fontWeight: '800', marginTop: 4 },
  goalHint: { color: colors.textDim, fontSize: 12, marginTop: 6, lineHeight: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: { width: 48, height: 52, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 10, fontWeight: '700' },
  badgeDay: { fontSize: 18, fontWeight: '800', marginTop: 2 },
  rowTitle: { color: colors.text, fontSize: 15, fontWeight: '700', textTransform: 'capitalize' },
  rowMeta: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  rowDuration: { color: colors.primary, fontSize: 17, fontWeight: '800' },
});

