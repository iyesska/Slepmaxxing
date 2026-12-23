import React, { useState, useMemo, useEffect } from 'react';
import { ScrollView, View, Text, StyleSheet, TextInput, Alert, TouchableOpacity } from 'react-native';
import { useAppStore } from '../../src/store/useAppStore';
import { colors, spacing, radius } from '../../src/ui/theme/tokens';
import { Card, SectionTitle, PrimaryButton, StatPill, EmptyState } from '../../src/ui/components/ui';
import { todayLocalDate, formatDateLong, average } from '../../src/core/utils';

const MOODS = ['Muy mal', 'Mal', 'Normal', 'Bien', 'Muy bien'];

export default function JournalScreen() {
  const journal = useAppStore((s) => s.journal);
  const addOrUpdateJournal = useAppStore((s) => s.addOrUpdateJournal);
  const removeJournal = useAppStore((s) => s.removeJournal);

  const today = todayLocalDate();
  const existing = journal.find((j) => j.date === today);

  const [date, setDate] = useState(existing?.date ?? today);
  const [mood, setMood] = useState(existing?.mood ?? 3);
  const [energy, setEnergy] = useState(existing?.energy ?? 3);
  const [sleepQuality, setSleepQuality] = useState(existing?.sleepQuality ?? 3);
  const [stress, setStress] = useState(existing?.stress ?? 3);
  const [caffeine, setCaffeine] = useState(existing?.caffeineMg != null ? String(existing.caffeineMg) : '');
  const [exercise, setExercise] = useState(existing?.exerciseMinutes != null ? String(existing.exerciseMinutes) : '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [saving, setSaving] = useState(false);

  // sync when existing changes (date selection simple: today)
  useEffect(() => {
    const e = journal.find((j) => j.date === date);
    if (e) {
      setMood(e.mood); setEnergy(e.energy); setSleepQuality(e.sleepQuality); setStress(e.stress);
      setCaffeine(e.caffeineMg != null ? String(e.caffeineMg) : '');
      setExercise(e.exerciseMinutes != null ? String(e.exerciseMinutes) : '');
      setNotes(e.notes ?? '');
    }
  }, [journal, date]);

  const save = async () => {
    setSaving(true);
    try {
      await addOrUpdateJournal({
        date,
        mood, energy, sleepQuality, stress,
        caffeineMg: caffeine.trim() ? Math.max(0, parseInt(caffeine, 10) || 0) : null,
        exerciseMinutes: exercise.trim() ? Math.max(0, parseInt(exercise, 10) || 0) : null,
        notes: notes.trim(),
      });
      Alert.alert('Guardado', 'Tu diario de hoy se guardó.');
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo guardar.');
    } finally { setSaving(false); }
  };

  const avgMood = average(journal.slice(0, 7).map((j) => j.mood));
  const avgStress = average(journal.slice(0, 7).map((j) => j.stress));
  const avgEnergy = average(journal.slice(0, 7).map((j) => j.energy));

  const Scale = ({ label, value, onChange, low, high }: { label: string; value: number; onChange: (n: number) => void; low: string; high: string }) => (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.valueLabel}>{value}/5</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[1,2,3,4,5].map((n) => (
          <TouchableOpacity key={n} onPress={() => onChange(n)} style={[styles.scaleBtn, value === n && styles.scaleBtnActive]}>
            <Text style={[styles.scaleText, value === n && styles.scaleTextActive]}>{n}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={styles.scaleHint}>{low}</Text><Text style={styles.scaleHint}>{high}</Text>
      </View>
    </View>
  );

  return (
    <ScrollView keyboardShouldPersistTaps="handled" style={styles.screen} contentContainerStyle={styles.content}>
      <SectionTitle title="Diario" subtitle="Conecta cómo te sientes con cómo duermes." />

      <View style={styles.pillsRow}>
        <StatPill label="Ánimo 7d" value={avgMood == null ? '—' : avgMood.toFixed(1)} />
        <StatPill label="Energía 7d" value={avgEnergy == null ? '—' : avgEnergy.toFixed(1)} />
        <StatPill label="Estrés 7d" value={avgStress == null ? '—' : avgStress.toFixed(1)} tone={avgStress != null && avgStress >= 4 ? 'warn' : 'default'} />
      </View>

      <SectionTitle title="Registro de hoy" subtitle={formatDateLong(today)} />
      <Card style={{ gap: 16 }}>
        <Scale label="Ánimo" value={mood} onChange={setMood} low="Muy bajo" high="Muy bien" />
        <Scale label="Energía" value={energy} onChange={setEnergy} low="Agotado" high="A tope" />
        <Scale label="Calidad de sueño (percibida)" value={sleepQuality} onChange={setSleepQuality} low="Muy mala" high="Excelente" />
        <Scale label="Estrés" value={stress} onChange={setStress} low="Bajo" high="Muy alto" />

        <View style={{ gap: 6 }}>
          <Text style={styles.label}>Cafeína (mg aprox., opcional)</Text>
          <TextInput value={caffeine} onChangeText={setCaffeine} style={styles.input} keyboardType="number-pad" placeholder="Ej. 120" placeholderTextColor={colors.textDim} />
        </View>
        <View style={{ gap: 6 }}>
          <Text style={styles.label}>Ejercicio (minutos, opcional)</Text>
          <TextInput value={exercise} onChangeText={setExercise} style={styles.input} keyboardType="number-pad" placeholder="Ej. 30" placeholderTextColor={colors.textDim} />
        </View>
        <View style={{ gap: 6 }}>
          <Text style={styles.label}>Notas</Text>
          <TextInput value={notes} onChangeText={setNotes} style={[styles.input, { minHeight: 90, textAlignVertical: 'top' }]} multiline placeholder="¿Qué influyó en tu día/sueño?" placeholderTextColor={colors.textDim} />
        </View>

        <PrimaryButton label={saving ? 'Guardando...' : (existing ? 'Actualizar diario' : 'Guardar diario')} onPress={save} disabled={saving} />
      </Card>

      <SectionTitle title="Entradas recientes" />
      {journal.length === 0 ? (
        <EmptyState title="Sin entradas aún" body="Tu diario te ayuda a detectar patrones (cafeína, estrés, ejercicio) junto a tu sueño." />
      ) : (
        <View style={{ gap: 10 }}>
          {journal.slice(0, 14).map((j) => (
            <Card key={j.id} style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{formatDateLong(j.date)}</Text>
                <TouchableOpacity onPress={() => { Alert.alert('Eliminar entrada', '¿Eliminar esta entrada del diario?', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Eliminar', style: 'destructive', onPress: () => removeJournal(j.id) }]); }}>
                  <Text style={{ color: colors.danger, fontSize: 12 }}>Eliminar</Text>
                </TouchableOpacity>
              </View>
              <Text style={{ color: colors.textMuted, fontSize: 13 }}>
                Ánimo {j.mood}/5 · Energía {j.energy}/5 · Estrés {j.stress}/5 · Sueño {j.sleepQuality}/5
              </Text>
              {(j.caffeineMg != null || j.exerciseMinutes != null) ? (
                <Text style={{ color: colors.textDim, fontSize: 12 }}>
                  {j.caffeineMg != null ? `Cafeína ${j.caffeineMg}mg` : ''}{j.caffeineMg != null && j.exerciseMinutes != null ? ' · ' : ''}{j.exerciseMinutes != null ? `Ejercicio ${j.exerciseMinutes} min` : ''}
                </Text>
              ) : null}
              {j.notes ? <Text style={{ color: colors.textMuted, fontSize: 13, lineHeight: 18 }}>{j.notes}</Text> : null}
            </Card>
          ))}
        </View>
      )}
      <View style={{ height: 28 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.lg },
  pillsRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  label: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  valueLabel: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  input: { backgroundColor: colors.bgElevated, color: colors.text, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 14, fontSize: 15 },
  scaleBtn: { flex: 1, minHeight: 42, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' },
  scaleBtnActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  scaleText: { color: colors.textMuted, fontWeight: '700' },
  scaleTextActive: { color: colors.primary },
  scaleHint: { color: colors.textDim, fontSize: 11 },
});
