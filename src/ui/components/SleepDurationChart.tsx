import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { colors, spacing, radius } from '../theme/tokens';
import { formatDuration, formatDateShort } from '../../core/utils';

export interface SleepBarDatum {
  date: string;
  minutes: number;
  goalMinutes?: number;
}

export function SleepDurationChart({ data, goalMinutes }: { data: SleepBarDatum[]; goalMinutes: number }) {
  const max = Math.max(goalMinutes, ...data.map((d) => d.minutes), 60);
  const height = 160;
  return (
    <View>
      <View style={styles.chartArea}>
        <View style={[styles.goalLine, { bottom: (goalMinutes / max) * height }]} />
        {data.map((d) => {
          const hasData = d.minutes > 0;
          const h = hasData ? Math.max(4, (d.minutes / max) * height) : 0;
          const hitGoal = d.minutes >= goalMinutes * 0.95;
          return (
            <View key={d.date} style={styles.barCol}>
              <View style={styles.barTrack}>
                {hasData ? <View style={[styles.barFill, { height: h, backgroundColor: hitGoal ? colors.primary : colors.accent }]} /> : null}
              </View>
              <Text style={styles.barLabel}>{formatDateShort(d.date).split(' ')[0]}</Text>
            </View>
          );
        })}
      </View>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: colors.primary }]} /><Text style={styles.legendText}>Meta cumplida</Text></View>
        <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: colors.accent }]} /><Text style={styles.legendText}>Bajo meta</Text></View>
        <Text style={styles.legendText}>Meta: {formatDuration(goalMinutes)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chartArea: { height: 190, flexDirection: 'row', alignItems: 'flex-end', gap: 6, paddingTop: 10 },
  goalLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderTopColor: colors.warn, borderStyle: 'dashed' },
  barCol: { flex: 1, alignItems: 'center', gap: 6 },
  barTrack: { width: '100%', height: 160, backgroundColor: '#0F1828', borderRadius: 8, justifyContent: 'flex-end', overflow: 'hidden', borderWidth: 1, borderColor: colors.borderSoft },
  barFill: { width: '100%', borderRadius: 8, minHeight: 2 },
  barLabel: { color: colors.textDim, fontSize: 10 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 10, flexWrap: 'wrap' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { color: colors.textMuted, fontSize: 12 },
});

