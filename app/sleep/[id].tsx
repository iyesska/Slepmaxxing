import React, { useMemo, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, TextInput, Alert, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAppStore } from '../../src/store/useAppStore';
import { colors, spacing, radius } from '../../src/ui/theme/tokens';
import { Card, SectionTitle, PrimaryButton } from '../../src/ui/components/ui';
import { computeSessionMetrics, isValidSessionRange } from '../../src/domain/sleep/metrics';
import { formatDuration, formatDateLong, localDateFromIso } from '../../src/core/utils';

export default function SleepDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const sessions = useAppStore((s) => s.sessions);
  const addOrUpdateSession = useAppStore((s) => s.addOrUpdateSession);
  const removeSession = useAppStore((s) => s.removeSession);
  const session = sessions.find((s) => s.id === id);

  const [startAt, setStartAt] = useState<Date>(session ? new Date(session.startAt) : new Date());
  const [endAt, setEndAt] = useState<Date>(session ? new Date(session.endAt) : new Date());
  const [interruptions, setInterruptions] = useState(String(session?.interruptionsCount ?? 0));
  const [interruptionMin, setInterruptionMin] = useState(String(session?.interruptionMinutes ?? 0));
  const [quality, setQuality] = useState(String(session?.qualityRating ?? 3));
  const [notes, setNotes] = useState(session?.notes ?? '');
  const [picker, setPicker] = useState<{ which: 'start' | 'end'; mode: 'date' | 'time' } | null>(null);
  const [saving, setSaving] = useState(false);

  const metrics = useMemo(() => computeSessionMetrics(startAt.toISOString(), endAt.toISOString(), Number(interruptionMin) || 0), [startAt, endAt, interruptionMin]);
  const valid = isValidSessionRange(startAt.toISOString(), endAt.toISOString());

  if (!session) {
    return (
      <View style={[styles.screen, { padding: spacing.lg }]}>
        <Card><Text style={{ color: colors.text }}>Sesión no encontrada.</Text></Card>
      </View>
    );
  }

  const onPick = (_: any, selected?: Date) => {
    if (Platform.OS === 'android') setPicker(null);
    if (!selected || !picker) return;
    const current = picker.which === 'start' ? startAt : endAt;
    const next = new Date(current);
    if (picker.mode === 'date') next.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());
    else next.setHours(selected.getHours(), selected.getMinutes(), 0, 0);
    if (picker.which === 'start') setStartAt(next); else setEndAt(next);
  };

  const save = async () => {
    if (!valid) { Alert.alert('Revisa los horarios', 'La hora de despertar debe ser posterior a la de dormir y dentro de 24 horas.'); return; }
    setSaving(true);
    try {
      await addOrUpdateSession({
        id: session.id,
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
        timezoneOffsetMinutes: session.timezoneOffsetMinutes,
        durationMinutes: metrics.durationMinutes,
        timeInBedMinutes: metrics.timeInBedMinutes,
        interruptionsCount: Math.max(0, parseInt(interruptions || '0', 10) || 0),
        interruptionMinutes: Math.max(0, parseInt(interruptionMin || '0', 10) || 0),
        qualityRating: Math.min(5, Math.max(1, parseInt(quality || '3', 10) || 3)),
        source: session.source,
        notes: notes.trim(),
      });
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo guardar.');
    } finally { setSaving(false); }
  };

  const onDelete = () => {
    Alert.alert('Eliminar sesión', 'Esto eliminará la sesión de sueño. Esta acción no se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => { await removeSession(session.id); router.back(); } },
    ]);
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" style={styles.screen} contentContainerStyle={styles.content}>
      <SectionTitle title="Detalle de sesión" subtitle={formatDateLong(localDateFromIso(session.endAt))} />

      <Card style={{ gap: 14 }}>
        <Text style={styles.label}>Me dormí</Text>
        <View style={styles.row}>
          <PrimaryButton label={startAt.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })} variant="ghost" onPress={() => setPicker({ which: 'start', mode: 'date' })} style={{ flex: 1 }} />
          <PrimaryButton label={startAt.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false })} variant="ghost" onPress={() => setPicker({ which: 'start', mode: 'time' })} style={{ flex: 1 }} />
        </View>
        <Text style={styles.label}>Me desperté</Text>
        <View style={styles.row}>
          <PrimaryButton label={endAt.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })} variant="ghost" onPress={() => setPicker({ which: 'end', mode: 'date' })} style={{ flex: 1 }} />
          <PrimaryButton label={endAt.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false })} variant="ghost" onPress={() => setPicker({ which: 'end', mode: 'time' })} style={{ flex: 1 }} />
        </View>
        <View style={styles.metricsBox}>
          <View style={styles.metric}><Text style={styles.metricValue}>{formatDuration(metrics.timeInBedMinutes)}</Text><Text style={styles.metricLabel}>En cama</Text></View>
          <View style={styles.metric}><Text style={[styles.metricValue, { color: colors.primary }]}>{formatDuration(metrics.durationMinutes)}</Text><Text style={styles.metricLabel}>Sueño estimado</Text></View>
          <View style={styles.metric}><Text style={styles.metricValue}>{metrics.timeInBedMinutes > 0 ? Math.round((metrics.durationMinutes / metrics.timeInBedMinutes) * 100) : 0}%</Text><Text style={styles.metricLabel}>Eficiencia</Text></View>
        </View>
        {!valid ? <Text style={styles.error}>El rango de horas no es válido.</Text> : null}
      </Card>

      <Card style={{ gap: 14 }}>
        <Text style={styles.label}>Interrupciones (número)</Text>
        <TextInput value={interruptions} onChangeText={setInterruptions} keyboardType="number-pad" style={styles.input} />
        <Text style={styles.label}>Minutos despierto en total</Text>
        <TextInput value={interruptionMin} onChangeText={setInterruptionMin} keyboardType="number-pad" style={styles.input} />
        <Text style={styles.label}>Calidad percibida (1-5)</Text>
        <View style={styles.row}>
          {['1', '2', '3', '4', '5'].map((v) => (
            <PrimaryButton key={v} label={v} variant={quality === v ? 'primary' : 'ghost'} onPress={() => setQuality(v)} style={{ flex: 1, minWidth: 0, paddingHorizontal: 0 }} />
          ))}
        </View>
        <Text style={styles.label}>Notas</Text>
        <TextInput value={notes} onChangeText={setNotes} style={[styles.input, { minHeight: 90, textAlignVertical: 'top' }]} multiline />
      </Card>

      <PrimaryButton label={saving ? 'Guardando...' : 'Guardar cambios'} onPress={save} disabled={saving || !valid} />
      <PrimaryButton label="Eliminar sesión" variant="danger" onPress={onDelete} />
      <View style={{ height: 30 }} />

      {picker ? (
        <DateTimePicker
          value={picker.which === 'start' ? startAt : endAt}
          mode={picker.mode}
          is24Hour
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onPick}
        />
      ) : null}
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
