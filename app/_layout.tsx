import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';
import { useAppStore } from '../src/store/useAppStore';
import { initDb } from '../src/data/db/database';
import { colors } from '../src/ui/theme/tokens';

export default function RootLayout() {
  const ready = useAppStore((s) => s.ready);
  const hydrate = useAppStore((s) => s.hydrate);

  useEffect(() => {
    (async () => {
      try {
        await initDb();
        await hydrate();
      } catch (e) {
        console.warn('[init] failed', e);
        // allow UI to render even if db/init fails so user sees error context on device logs
        useAppStore.setState({ ready: true, loading: false });
      }
    })();
  }, [hydrate]);

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <StatusBar style="light" />
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="sleep/new" options={{ title: 'Registrar sueño', presentation: 'modal' }} />
        <Stack.Screen name="sleep/[id]" options={{ title: 'Detalle de sueño' }} />
        <Stack.Screen name="alarm/[id]" options={{ title: 'Alarma', presentation: 'modal' }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      </Stack>
    </View>
  );
}
