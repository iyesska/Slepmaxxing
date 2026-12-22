import { colors, radius, spacing, typography, shadow } from '../theme/tokens';
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle, TextStyle } from 'react-native';

export function Screen({ children, scroll = false, style }: { children: React.ReactNode; scroll?: boolean; style?: ViewStyle }) {
  return <View style={[styles.screen, style]}>{children}</View>;
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function PrimaryButton({ label, onPress, variant = 'primary', disabled, style }: { label: string; onPress: () => void; variant?: 'primary' | 'ghost' | 'danger'; disabled?: boolean; style?: ViewStyle }) {
  return (
    <TouchableOpacity onPress={onPress} disabled={disabled} activeOpacity={0.85}
      style={[styles.btn, variant === 'primary' && styles.btnPrimary, variant === 'ghost' && styles.btnGhost, variant === 'danger' && styles.btnDanger, disabled && { opacity: 0.5 }, style]}>
      <Text style={[styles.btnText, variant === 'ghost' && { color: colors.text }, variant === 'danger' && { color: '#1a0b0d' }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export function StatPill({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'good' | 'warn' | 'bad' }) {
  const toneColor = tone === 'good' ? colors.success : tone === 'warn' ? colors.warn : tone === 'bad' ? colors.danger : colors.primary;
  return (
    <View style={[styles.pill, { borderColor: toneColor + '55', backgroundColor: toneColor + '12' }]}> 
      <Text style={styles.pillValue}>{value}</Text>
      <Text style={styles.pillLabel}>{label}</Text>
    </View>
  );
}

export function EmptyState({ title, body, actionLabel, onAction }: { title: string; body: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: spacing.xl }}>
      <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700', marginBottom: 8, textAlign: 'center' }}>{title}</Text>
      <Text style={{ color: colors.textMuted, fontSize: 14, lineHeight: 20, textAlign: 'center', marginBottom: actionLabel ? 16 : 0 }}>{body}</Text>
      {actionLabel && onAction ? <PrimaryButton label={actionLabel} onPress={onAction} style={{ minWidth: 180 }} /> : null}
    </Card>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, ...shadow.card },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.md, gap: 12 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '700' },
  sectionSubtitle: { color: colors.textMuted, fontSize: 13, marginTop: 4, lineHeight: 18 },
  btn: { minHeight: 48, borderRadius: radius.md, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  btnPrimary: { backgroundColor: colors.primary },
  btnGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border },
  btnDanger: { backgroundColor: colors.danger },
  btnText: { color: '#08211D', fontSize: 15, fontWeight: '700' },
  pill: { minWidth: 92, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.md, borderWidth: 1, alignItems: 'flex-start' },
  pillValue: { color: colors.text, fontSize: 18, fontWeight: '700' },
  pillLabel: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bgElevated },
  chipActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  chipText: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: colors.primary },
});

