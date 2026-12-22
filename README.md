# Slepmaxxing

Slepmaxxing es una app móvil (Expo / React Native + TypeScript) para registrar, entender y mejorar tu sueño con un enfoque **local-first** y privacidad por defecto.

> Aviso: Slepmaxxing ofrece métricas e insights informativos. No es un dispositivo médico y no realiza diagnósticos.

## Qué incluye

- Dashboard con Sleep Score (0-100) transparente y desglose por componentes.
- Registro manual de sesiones de sueño (hora de dormir/despertar, despertares, calidad).
- Diario (ánimo, energía, estrés, cafeína, ejercicio, notas).
- Insights locales: deuda de sueño, consistencia circadiana, tendencias 7/30 días.
- Rachas y resumen semanal para mantener constancia.
- Coach local basado en reglas (sin IA de pago, sin diagnósticos médicos).
- Alarmas y recordatorios locales programados con notificaciones.
- Exportación CSV/JSON desde el dispositivo.
- Persistencia local con SQLite.

## Descargar APK (Android)

- La APK se genera automáticamente con GitHub Actions (`.github/workflows/android-apk.yml`).
- En GitHub: pestaña **Actions** (workflow "Android APK") para descargar el artifact, o **Releases** para el APK publicado.
- Build de prueba (debug): se instala directamente en Android (puede pedir permitir instalación desde origen desconocido). No es build de Play Store.

## Desarrollo

```bash
npm install
npx expo start
```

Comprobaciones:

```bash
npm run typecheck
npm test -- --runInBand
```

## Privacidad

- Los datos se guardan localmente en el dispositivo (SQLite).
- No hay login ni sincronización en la nube en v1.
- La exportación es manual (CSV/JSON).
- El score y las recomendaciones son estimaciones informativas, no diagnósticos médicos.

## Estructura

- `app/` — rutas/pantallas (Expo Router)
- `src/core/` — tipos, utilidades y constantes
- `src/data/` — SQLite + repositorios
- `src/domain/` — lógica de score, deuda, circadiana, coach
- `src/services/` — notificaciones/alarmas
- `src/store/` — estado global (Zustand)
- `src/ui/` — componentes y tema
- `docs/` — auditoría, plan y definición del score

## Licencia

MIT (ver `LICENSE`).
