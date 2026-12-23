import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppStore } from '../src/store/useAppStore';
import { colors, spacing, radius } from '../src/ui/theme/tokens';
import { Card, PrimaryButton } from '../src/ui/components/ui';
import { StatusBar } from 'expo-status-bar';

export default function OnboardingScreen() {
  const router = useRouter();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const [name, setName] = useState('');
  const [goalHours, setGoalHours] = useState('8');
  const [goalMins, setGoalMins] = useState('0');
  const [bedtime, setBedtime] = useState('23:00');
  const [waketime, setWaketime] = useState('07:00');
  const [saving, setSaving] = useState(false);

  const onContinue = async () => {
    const total = Math.max(240, Math.min(720, (parseInt(goalHours || '8', 10) || 8) * 60 + (parseInt(goalMins || '0', 10) || 0)));
    const hhmm = /^\d{2}:\d{2}$/;
    if (!hhmm.test(bedtime) || !hhmm.test(waketime)) {
      Alert.alert('Formato inválido', 'Usa formato HH:MM para las horas (ej. 23:00).');
      return;
    }
    setSaving(true);
    try {
      await completeOnboarding(name.trim(), total, bedtime, waketime);
      router.replace('/(tabs)');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>SLEPMAXXING</Text>
        <Text style={styles.title}>Tu sueño,{"\n"}en serio.</Text>
        <Text style={styles.subtitle}>
          Seguimiento local, análisis claro y recomendaciones honestas. Sin cuentas obligatorias, sin humo.
        </Text>

        <Card style={{ gap: 14, marginTop: 18 }}>
          <Text style={styles.label}>¿Cómo te llamas? (opcional)</Text>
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

          <Text style={styles.label}>Horario objetivo</Text>
          <View style={styles.row}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.smallLabel}>Dormir (HH:MM)</Text>
              <TextInput value={bedtime} onChangeText={setBedtime} style={styles.input} placeholder="23:00" placeholderTextColor={colors.textDim} />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.smallLabel}>Despertar (HH:MM)</Text>
              <TextInput value={waketime} onChangeText={setWaketime} style={styles.input} placeholder="07:00" placeholderTextColor={colors.textDim} />
            </View>
          </View>
        </Card>

        <View style={{ marginTop: 18, gap: 10 }}>
          <PrimaryButton label={saving ? 'Guardando...' : 'Empezar'} onPress={onContinue} disabled={saving} />
          <Text style={styles.privacy}>Tus datos se guardan solo en este dispositivo. Puedes exportarlos cuando quieras.</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.xl, paddingTop: 80, paddingBottom: 40 },
  eyebrow: { color: colors.primary, fontSize: 12, fontWeight: '800', letterSpacing: 1.4, marginBottom: 12 },
  title: { color: colors.text, fontSize: 40, fontWeight: '800', lineHeight: 44 },
  subtitle: { color: colors.textMuted, fontSize: 15, lineHeight: 22, marginTop: 14, maxWidth: 320 },
  label: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  smallLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  input: { backgroundColor: colors.bgElevated, color: colors.text, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 14, fontSize: 15 },
  row: { flexDirection: 'row', gap: 10 },
  privacy: { color: colors.textDim, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 4 },
});
