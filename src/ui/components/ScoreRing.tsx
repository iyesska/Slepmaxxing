import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { colors, spacing } from '../theme/tokens';

interface Props {
  score: number | null;
  size?: number;
  label?: string;
}

export function ScoreRing({ score, size = 168, label = 'Sleep Score' }: Props) {
  const safe = score == null ? 0 : Math.max(0, Math.min(100, score));
  const tone = score == null ? colors.border : safe >= 75 ? colors.primary : safe >= 55 ? colors.warn : colors.danger;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = (safe / 100) * c;

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
            <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.border} strokeWidth={stroke} fill={colors.bgCard} />
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={tone}
              strokeWidth={stroke}
              fill="none"
              strokeDasharray={`${dash} ${c - dash}`}
              strokeLinecap="round"
            />
          </G>
        </Svg>
        <View style={styles.center}>
          <Text style={styles.value}>{score == null ? '—' : Math.round(safe)}</Text>
          <Text style={styles.outOf}>/ 100</Text>
        </View>
      </View>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  value: { color: colors.text, fontSize: 42, fontWeight: '800', lineHeight: 46 },
  outOf: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  label: { color: colors.textMuted, fontSize: 13, marginTop: spacing.md, fontWeight: '600', letterSpacing: 0.3 },
});
