import React, { useEffect, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, TextInput, Switch, Alert, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../../src/store/useAppStore';
import { colors, spacing, radius } from '../../src/ui/theme/tokens';
import { Card, SectionTitle, PrimaryButton } from '../../src/ui/components/ui';
import { ensureNotificationSetup, rescheduleAllAlarms, sendTestNotification, cancelAlarmNotifications, scheduleAlarm, cancelReminderByKind, syncReminders } from '../../src/services/notifications/alarms';

export default function ProfileScreen() {
  const router = useRouter();
  const prefs = useAppStore((s) => s.prefs);
  const goal = useAppStore((s) => s.goal);
  const alarms = useAppStore((s) => s.alarms);
  const savePrefs = useAppStore((s) => s.savePrefs);
  const setGoal = useAppStore((s) => s.setGoal);
  const toggleAlarm = useAppStore((s) => s.toggleAlarm);
  const wipeAllData = useAppStore((s) => s.wipeAllData);
  const sessions = useAppStore((s) => s.sessions);
  const journal = useAppStore((s) => s.journal);

  const [name, setName] = useState(prefs.userName);
  const [goalHours, setGoalHours] = useState(String(Math.floor((goal?.targetSleepMinutes ?? prefs.sleepGoalMinutes) / 60)));
  const [goalMins, setGoalMins] = useState(String((goal?.targetSleepMinutes ?? prefs.sleepGoalMinutes) % 60));
  const [bedtime, setBedtime] = useState(goal?.targetBedtime ?? prefs.targetBedtime);
  const [waketime, setWakeTime] = useState(goal?.targetWakeTime ?? prefs.targetWakeTime);
  const [notifReady, setNotifReady] = useState<boolean | null>(null);

  useEffect(() => { ensureNotificationSetup().then(setNotifReady).catch(() => setNotifReady(false)); }, []);

  const saveProfile = async () => {
    const total = Math.max(240, Math.min(720, (parseInt(goalHours || '8', 10) || 8) * 60 + (parseInt(goalMins || '0', 10) || 0)));
    const hhmm = /^\d{2}:\d{2}$/;
    if (!hhmm.test(bedtime) || !hhmm.test(waketime)) { Alert.alert('Formato inválido', 'Usa HH:MM en horarios.'); return; }
    await savePrefs({ userName: name.trim() });
    await setGoal({ targetSleepMinutes: total, targetBedtime: bedtime, targetWakeTime: waketime });
    Alert.alert('Guardado', 'Tu perfil y meta de sueño se actualizaron.');
  };

  const onToggleAlarm = async (id: string, enabled: boolean) => {
    await toggleAlarm(id, enabled);
    const alarm = alarms.find((a) => a.id === id);
    if (alarm) {
      const next = { ...alarm, enabled };
      if (enabled) { const ok = await ensureNotificationSetup(); if (ok) await scheduleAlarm(next); }
      else await cancelAlarmNotifications(id);
    }
  };

  const doReschedule = async () => {
    const ok = await ensureNotificationSetup();
    if (!ok) { Alert.alert('Permiso requerido', 'Activa las notificaciones del sistema para recibir alarmas y recordatorios.'); return; }
    await rescheduleAllAlarms(alarms);
    await syncReminders(prefs);
    Alert.alert('Listo', 'Alarmas y recordatorios reprogramados.');
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" style={styles.screen} contentContainerStyle={styles.content}>
      <SectionTitle title="Perfil" subtitle="Metas, alarmas y preferencias. Todo local en tu dispositivo." />

      <Card style={{ gap: 14 }}>
        <Text style={styles.label}>Nombre</Text>
        <TextInput value={name} onChangeText={setName} style={styles.input} placeholder="Tu nombre" placeholderTextColor={colors.textDim} />

        <Text style={styles.label}>Meta de sueño</Text>
        <View style={styles.row}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={styles.smallLabel}>Horas</Text>
            <TextInput value={goalHours} onChangeText={setGoalHours} style={styles.input} keyboardType="number-pad" />
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={styles.smallLabel}>Minutos</Text>
            <TextInput value={goalMins} onChangeText={setGoalMins} style={styles.input} keyboardType="number-pad" />
          </View>
        </View>

        <View style={styles.row}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={styles.smallLabel}>Hora objetivo dormir (HH:MM)</Text>
            <TextInput value={bedtime} onChangeText={setBedtime} style={styles.input} placeholder="23:00" placeholderTextColor={colors.textDim} />
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={styles.smallLabel}>Hora objetivo despertar (HH:MM)</Text>
            <TextInput value={waketime} onChangeText={setWakeTime} style={styles.input} placeholder="07:00" placeholderTextColor={colors.textDim} />
          </View>
        </View>

        <PrimaryButton label="Guardar perfil y meta" onPress={saveProfile} />
      </Card>

      <SectionTitle title="Alarmas" subtitle="Locales y programadas en el dispositivo. Sin fases de sueño simuladas." right={<TouchableOpacity style={styles.addSmall} onPress={() => router.push('/alarm/new')}><Ionicons name="add" size={20} color="#08211D" /></TouchableOpacity>} />
      <Card style={{ gap: 10 }}>
        <View style={styles.rowBetween}>
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>Permiso de notificaciones</Text>
          <Text style={{ color: notifReady ? colors.success : colors.warn, fontSize: 13, fontWeight: '700' }}>{notifReady == null ? '...' : notifReady ? 'Concedido' : 'Pendiente / denegado'}</Text>
        </View>
        {!notifReady ? <PrimaryButton label="Activar notificaciones" variant="ghost" onPress={async () => { const ok = await ensureNotificationSetup(); setNotifReady(ok); if (!ok) Alert.alert('Permiso requerido', 'Activa las notificaciones de Slepmaxxing en Ajustes de Android para recibir alarmas y recordatorios.'); }} /> : null}
        {alarms.length === 0 ? (
          <Text style={{ color: colors.textMuted, fontSize: 14, lineHeight: 20 }}>No tienes alarmas. Crea una para despertar a la hora que quieres.</Text>
        ) : alarms.map((a) => (
          <TouchableOpacity key={a.id} onPress={() => router.push(/alarm/ as any)} style={styles.alarmRow} activeOpacity={0.8}>
            <View style={{ flex: 1 }}>
              <Text style={styles.alarmTime}>{a.timeHHMM}</Text>
              <Text style={styles.alarmLabel}>{a.label}</Text>
              <Text style={styles.alarmDays}>{formatDays(a.days)}</Text>
            </View>
            <Switch value={a.enabled} onValueChange={(v) => onToggleAlarm(a.id, v)} trackColor={{ false: colors.border, true: colors.primary + '88' }} thumbColor={a.enabled ? colors.primary : '#8897AA'} />
          </TouchableOpacity>
        ))}
        <View style={styles.row}>
          <PrimaryButton label="Nueva alarma" variant="ghost" onPress={() => router.push('/alarm/new')} style={{ flex: 1 }} />
          <PrimaryButton label="Probar notif." variant="ghost" onPress={async () => { try { await sendTestNotification(); Alert.alert('Enviada', 'Llega en ~2 segundos.'); } catch { Alert.alert('Error', 'No se pudo enviar.'); } }} style={{ flex: 1 }} />
        </View>
        <PrimaryButton label="Reprogramar alarmas y recordatorios" variant="ghost" onPress={doReschedule} />
      </Card>

      <SectionTitle title="Recordatorios" subtitle="Notificaciones suaves para mantener el hábito (locales)." />
      <Card style={{ gap: 12 }}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Recordatorio matutino</Text>
            <Text style={styles.smallNote}>Te recuerda registrar cómo dormiste.</Text>
          </View>
          <Switch value={prefs.reminderMorningEnabled} onValueChange={(v) => savePrefs({ reminderMorningEnabled: v })} trackColor={{ false: colors.border, true: colors.primary + '88' }} thumbColor={prefs.reminderMorningEnabled ? colors.primary : '#8897AA'} />
        </View>
        <TextInput value={prefs.reminderMorningTime} onChangeText={(v) => savePrefs({ reminderMorningTime: v })} style={styles.input} placeholder="09:00" placeholderTextColor={colors.textDim} />

        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Recordatorio nocturno</Text>
            <Text style={styles.smallNote}>Te recuerda empezar a desconectar antes de dormir.</Text>
          </View>
          <Switch value={prefs.reminderEveningEnabled} onValueChange={(v) => savePrefs({ reminderEveningEnabled: v })} trackColor={{ false: colors.border, true: colors.primary + '88' }} thumbColor={prefs.reminderEveningEnabled ? colors.primary : '#8897AA'} />
        </View>
        <TextInput value={prefs.reminderEveningTime} onChangeText={(v) => savePrefs({ reminderEveningTime: v })} style={styles.input} placeholder="22:30" placeholderTextColor={colors.textDim} />
        <Text style={styles.smallNote}>Los recordatorios usan notificaciones locales. Puedes desactivarlos cuando quieras.</Text>
      </Card>

      <SectionTitle title="Privacidad y datos" />
      <Card style={{ gap: 10 }}>
        <Text style={styles.bodyText}>Slepmaxxing guarda tus datos localmente en este dispositivo (SQLite). No hay cuenta obligatoria, no se venden datos y no se envían a servidores en v1.</Text>
        <Text style={styles.bodyText}>El coach usa reglas transparentes sobre tus registros. No es diagnóstico médico.</Text>
      </Card>

      <SectionTitle title="Acerca de" />
      <Card style={{ gap: 8 }}>
        <Text style={styles.aboutName}>Slepmaxxing</Text>
        <Text style={styles.bodyText}>v0.1.0 · Android (debug)</Text>
        <Text style={styles.bodyText}>Hecho para ayudarte a dormir mejor con datos claros y privacidad por defecto.</Text>
        <Text style={styles.smallNote}>Datos locales: {sessions.length} sesiones · {journal.length} entradas de diario · {alarms.length} alarmas.</Text>
      </Card>

      <SectionTitle title="Zona de peligro" subtitle="Acciones destructivas en este dispositivo." />
      <Card style={{ gap: 10 }}>
        <Text style={styles.bodyText}>Borra sesiones, diario, alarmas y preferencias locales. No se puede deshacer.</Text>
        <PrimaryButton label="Borrar todos los datos" variant="danger" onPress={() => {
          Alert.alert('Borrar todo', 'Esto eliminará sesiones, diario, alarmas y preferencias en este dispositivo. No se puede deshacer.', [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Borrar todo', style: 'destructive', onPress: async () => {
              try { for (const a of alarms) await cancelAlarmNotifications(a.id); } catch {}
              try { await cancelReminderByKind('morning'); await cancelReminderByKind('evening'); } catch {}
              await wipeAllData();
              Alert.alert('Listo', 'Datos locales borrados.');
            } },
          ]);
        }} />
      </Card>
      <View style={{ height: 28 }} />
    </ScrollView>
  );
}

function formatDays(days: number[]) {
  const names = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  if (days.length === 7) return 'Todos los días';
  if (days.length === 5 && [1,2,3,4,5].every((d) => days.includes(d))) return 'Lunes a viernes';
  if (days.length === 2 && days.includes(0) && days.includes(6)) return 'Fin de semana';
  return days.slice().sort((a,b)=>a-b).map((d) => names[d]).join(', ');
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.lg },
  label: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  smallLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  smallNote: { color: colors.textDim, fontSize: 12, lineHeight: 17, marginTop: 4 },
  input: { backgroundColor: colors.bgElevated, color: colors.text, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 14, fontSize: 15 },
  row: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addSmall: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  alarmRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  alarmTime: { color: colors.text, fontSize: 28, fontWeight: '800' },
  alarmLabel: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  alarmDays: { color: colors.textDim, fontSize: 12, marginTop: 2 },
  bodyText: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  aboutName: { color: colors.text, fontSize: 20, fontWeight: '800' },
});
