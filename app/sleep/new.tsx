import React, { useState } from 'react';
import { ScrollView, View, Text, StyleSheet, TextInput, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAppStore } from '../../src/store/useAppStore';
import { colors, spacing, radius } from '../../src/ui/theme/tokens';
import { Card, SectionTitle, PrimaryButton } from '../../src/ui/components/ui';
import { computeSessionMetrics, isValidSessionRange } from '../../src/domain/sleep/metrics';
import { formatDuration, formatClock } from '../../src/core/utils';

function roundTo5(date: Date) {
  const ms = 1000 * 60 * 5;
  return new Date(Math.round(date.getTime() / ms) * ms);
}

export default function NewSleepScreen() {
  const router = useRouter();
  const addOrUpdateSession = useAppStore((s) => s.addOrUpdateSession);
  const now = new Date();
  const defaultStart = new Date(now); defaultStart.setHours(23, 0, 0, 0); defaultStart.setDate(defaultStart.getDate() - 1);
  const defaultEnd = new Date(now); defaultEnd.setHours(7, 0, 0, 0);

  const [startAt, setStartAt] = useState<Date>(defaultStart);
  const [endAt, setEndAt] = useState<Date>(defaultEnd);
  const [interruptions, setInterruptions] = useState('0');
  const [interruptionMin, setInterruptionMin] = useState('0');
  const [quality, setQuality] = useState('3');
  const [notes, setNotes] = useState('');
  const [picker, setPicker] = useState<{ which: 'start' | 'end'; mode: 'date' | 'time' } | null>(null);
  const [saving, setSaving] = useState(false);

  const metrics = computeSessionMetrics(startAt.toISOString(), endAt.toISOString(), Number(interruptionMin) || 0);
  const valid = isValidSessionRange(startAt.toISOString(), endAt.toISOString());

  const onSave = async () => {
    if (!valid) {
      Alert.alert('Revisa los horarios', 'La hora de despertar debe ser posterior a la de dormir y dentro de 24 horas.');
      return;
    }
    setSaving(true);
    try {
      await addOrUpdateSession({
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
        timezoneOffsetMinutes: -new Date().getTimezoneOffset(),
        durationMinutes: metrics.durationMinutes,
        timeInBedMinutes: metrics.timeInBedMinutes,
        interruptionsCount: Math.max(0, parseInt(interruptions || '0', 10) || 0),
        interruptionMinutes: Math.max(0, parseInt(interruptionMin || '0', 10) || 0),
        qualityRating: Math.min(5, Math.max(1, parseInt(quality || '3', 10) || 3)),
        source: 'manual',
        notes: notes.trim(),
      });
      router.back();
    } catch (e: any) {
      Alert.alert('No se pudo guardar', e?.message ?? 'Error desconocido');
    } finally {
      setSaving(false);
    }
  };

  const showPicker = (which: 'start' | 'end', mode: 'date' | 'time') => setPicker({ which, mode });

  const onPick = (_: any, selected?: Date) => {
    if (Platform.OS === 'android') setPicker(null);
    if (!selected || !picker) return;
    const current = picker.which === 'start' ? startAt : endAt;
    const next = new Date(current);
    if (picker.mode === 'date') {
      next.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
    } else {
      next.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
    }
    if (picker.which === 'start') setStartAt(next); else setEndAt(next);
  };

  const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );

  return (
    <ScrollView keyboardShouldPersistTaps="handled" style={styles.screen} contentContainerStyle={styles.content}>
      <SectionTitle title="Nueva sesión" subtitle="Registra tu sueño manualmente. No inventamos datos." />

      <Card style={{ gap: 14 }}>
        <Field label="Me dormí">
          <View style={styles.row}>
            <PrimaryButton label={startAt.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })} variant="ghost" onPress={() => showPicker('start', 'date')} style={{ flex: 1 }} />
            <PrimaryButton label={startAt.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false })} variant="ghost" onPress={() => showPicker('start', 'time')} style={{ flex: 1 }} />
          </View>
        </Field>
        <Field label="Me desperté">
          <View style={styles.row}>
            <PrimaryButton label={endAt.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })} variant="ghost" onPress={() => showPicker('end', 'date')} style={{ flex: 1 }} />
            <PrimaryButton label={endAt.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false })} variant="ghost" onPress={() => showPicker('end', 'time')} style={{ flex: 1 }} />
          </View>
        </Field>

        <View style={styles.metricsBox}>
          <View style={styles.metric}><Text style={styles.metricValue}>{formatDuration(metrics.timeInBedMinutes)}</Text><Text style={styles.metricLabel}>En cama</Text></View>
          <View style={styles.metric}><Text style={[styles.metricValue, { color: colors.primary }]}>{formatDuration(metrics.durationMinutes)}</Text><Text style={styles.metricLabel}>Sueño estimado</Text></View>
          <View style={styles.metric}><Text style={styles.metricValue}>{metrics.timeInBedMinutes > 0 ? Math.round((metrics.durationMinutes / metrics.timeInBedMinutes) * 100) : 0}%</Text><Text style={styles.metricLabel}>Eficiencia</Text></View>
        </View>
        {!valid ? <Text style={styles.error}>El rango de horas no es válido.</Text> : null}
      </Card>

      <Card style={{ gap: 14 }}>
        <Field label="Interrupciones (número)">
          <TextInput value={interruptions} onChangeText={setInterruptions} keyboardType="number-pad" style={styles.input} placeholder="0" placeholderTextColor={colors.textDim} />
        </Field>
        <Field label="Minutos despierto en total">
          <TextInput value={interruptionMin} onChangeText={setInterruptionMin} keyboardType="number-pad" style={styles.input} placeholder="0" placeholderTextColor={colors.textDim} />
        </Field>
        <Field label="Calidad percibida (1-5)">
          <View style={styles.row}>
            {['1','2','3','4','5'].map((v) => (
              <PrimaryButton key={v} label={v} variant={quality === v ? 'primary' : 'ghost'} onPress={() => setQuality(v)} style={{ flex: 1, minWidth: 0, paddingHorizontal: 0 }} />
            ))}
          </View>
        </Field>
        <Field label="Notas (opcional)">
          <TextInput value={notes} onChangeText={setNotes} style={[styles.input, { minHeight: 90, textAlignVertical: 'top' }]} placeholder="Cafeína tarde, estrés, siesta..." placeholderTextColor={colors.textDim} multiline />
        </Field>
      </Card>

      <PrimaryButton label={saving ? 'Guardando...' : 'Guardar sesión'} onPress={onSave} disabled={saving || !valid} />
      <PrimaryButton label="Cancelar" variant="ghost" onPress={() => router.back()} />

      {picker ? (
        <DateTimePicker
          value={picker.which === 'start' ? startAt : endAt}
          mode={picker.mode}
          is24Hour
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onPick}
        />
      ) : null}
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.lg },
  label: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 10 },
  input: { backgroundColor: colors.bgElevated, color: colors.text, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 14, fontSize: 15 },
  metricsBox: { flexDirection: 'row', gap: 10, marginTop: 4 },
  metric: { flex: 1, backgroundColor: colors.bgElevated, borderRadius: radius.md, padding: 12, borderWidth: 1, borderColor: colors.borderSoft },
  metricValue: { color: colors.text, fontSize: 18, fontWeight: '800' },
  metricLabel: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
  error: { color: colors.danger, fontSize: 13 },
});
