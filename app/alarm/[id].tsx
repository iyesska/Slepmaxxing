import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, TextInput, Switch, Alert, TouchableOpacity, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAppStore } from '../../src/store/useAppStore';
import { colors, spacing, radius } from '../../src/ui/theme/tokens';
import { Card, SectionTitle, PrimaryButton } from '../../src/ui/components/ui';
import { scheduleAlarm, cancelAlarmNotifications, ensureNotificationSetup } from '../../src/services/notifications/alarms';

const DAYS = [
  { k: 1, l: 'L' }, { k: 2, l: 'M' }, { k: 3, l: 'X' }, { k: 4, l: 'J' }, { k: 5, l: 'V' }, { k: 6, l: 'S' }, { k: 0, l: 'D' },
];

export default function AlarmEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const alarms = useAppStore((s) => s.alarms);
  const addOrUpdateAlarm = useAppStore((s) => s.addOrUpdateAlarm);
  const removeAlarm = useAppStore((s) => s.removeAlarm);

  const existing = alarms.find((a) => a.id === id);
  const isNew = id === 'new' || !existing;

  const [label, setLabel] = useState(existing?.label ?? 'Despertar');
  const [timeHHMM, setTimeHHMM] = useState(existing?.timeHHMM ?? '07:00');
  const [days, setDays] = useState<number[]>(existing?.days ?? [1, 2, 3, 4, 5]);
  const [enabled, setEnabled] = useState(existing?.enabled ?? true);
  const [vibrate, setVibrate] = useState(existing?.vibrate ?? true);
  const [gradualVolume, setGradualVolume] = useState(existing?.gradualVolume ?? false);
  const [snoozeMinutes, setSnoozeMinutes] = useState(String(existing?.snoozeMinutes ?? 9));
  const [saving, setSaving] = useState(false);

  useEffect(() => { ensureNotificationSetup().catch(() => {}); }, []);

  const toggleDay = (d: number) => setDays((prev) => prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort((a,b)=>a-b));

  const save = async () => {
    const valid = /^\d{2}:\d{2}$/.test(timeHHMM);
    if (!valid) { Alert.alert('Hora inválida', 'Usa formato HH:MM (24h), por ejemplo 07:30.'); return; }
    const [hh, mm] = timeHHMM.split(':').map(Number);
    if (hh > 23 || mm > 59) { Alert.alert('Hora inválida', 'Revisa la hora.'); return; }
    setSaving(true);
    try {
      const saved = await addOrUpdateAlarm({
        id: isNew ? undefined : existing!.id,
        label: label.trim() || 'Alarma',
        timeHHMM,
        days: days.length ? days : [0, 1, 2, 3, 4, 5, 6],
        enabled,
        vibrate,
        soundName: 'default',
        gradualVolume,
        snoozeMinutes: Math.max(0, parseInt(snoozeMinutes || '9', 10) || 9),
        smartWindowMinutes: null,
      });
      const ok = await ensureNotificationSetup();
      if (ok) await scheduleAlarm(saved);
      else Alert.alert('Permiso requerido', 'Activa las notificaciones para que la alarma funcione.');
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo guardar la alarma.');
    } finally {
      setSaving(false);
    }
  };

  const onDelete = () => {
    if (isNew || !existing) return;
    Alert.alert('Eliminar alarma', '¿Seguro que quieres eliminar esta alarma?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => { await cancelAlarmNotifications(existing.id); await removeAlarm(existing.id); router.back(); } },
    ]);
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" style={styles.screen} contentContainerStyle={styles.content}>
      <SectionTitle title={isNew ? 'Nueva alarma' : 'Editar alarma'} subtitle="Alarmas locales. En Android se programan como notificaciones de alta prioridad." />

      <Card style={{ gap: 14 }}>
        <View style={{ gap: 6 }}>
          <Text style={styles.label}>Nombre</Text>
          <TextInput value={label} onChangeText={setLabel} style={styles.input} placeholder="Despertar" placeholderTextColor={colors.textDim} />
        </View>
        <View style={{ gap: 6 }}>
          <Text style={styles.label}>Hora (HH:MM, 24h)</Text>
          <TextInput value={timeHHMM} onChangeText={setTimeHHMM} style={[styles.input, styles.timeInput]} placeholder="07:00" placeholderTextColor={colors.textDim} keyboardType="numbers-and-punctuation" maxLength={5} />
        </View>
        <View style={{ gap: 8 }}>
          <Text style={styles.label}>Días</Text>
          <View style={styles.daysRow}>
            {DAYS.map((d) => (
              <TouchableOpacity key={d.k} onPress={() => toggleDay(d.k)} style={[styles.day, days.includes(d.k) && styles.dayActive]}>
                <Text style={[styles.dayText, days.includes(d.k) && styles.dayTextActive]}>{d.l}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Card>

      <Card style={{ gap: 14 }}>
        <Row label="Activada" value={enabled} onChange={setEnabled} />
        <Row label="Vibración" value={vibrate} onChange={setVibrate} />
        <Row label="Volumen gradual (best effort)" value={gradualVolume} onChange={setGradualVolume} />
        <View style={{ gap: 6 }}>
          <Text style={styles.label}>Snooze (minutos)</Text>
          <TextInput value={snoozeMinutes} onChangeText={setSnoozeMinutes} style={styles.input} keyboardType="number-pad" placeholder="9" placeholderTextColor={colors.textDim} />
        </View>
      </Card>

      <Text style={styles.note}>Nota: en algunos dispositivos Android debes permitir alarmas/notificaciones exactas y desactivar optimización de batería para máxima confiabilidad. Esta alarma usa notificaciones locales programadas (sin señal de fases de sueño).</Text>

      <PrimaryButton label={saving ? 'Guardando...' : 'Guardar alarma'} onPress={save} disabled={saving} />
      {!isNew ? <PrimaryButton label="Eliminar" variant="danger" onPress={onDelete} /> : null}
      <PrimaryButton label="Cancelar" variant="ghost" onPress={() => router.back()} />
      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

function Row({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.switchRow}>
      <Text style={styles.switchLabel}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ false: colors.border, true: colors.primary + '88' }} thumbColor={value ? colors.primary : '#8897AA'} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.lg },
  label: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  input: { backgroundColor: colors.bgElevated, color: colors.text, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 14, fontSize: 15 },
  timeInput: { fontSize: 28, fontWeight: '800', letterSpacing: 1, paddingVertical: 16 },
  daysRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  day: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgElevated },
  dayActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  dayText: { color: colors.textMuted, fontWeight: '700' },
  dayTextActive: { color: colors.primary },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switchLabel: { color: colors.text, fontSize: 15 },
  note: { color: colors.textDim, fontSize: 12, lineHeight: 18 },
});
